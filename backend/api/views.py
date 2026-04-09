import os

from django.db.utils import OperationalError, ProgrammingError
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Scheme
from .permissions import IsAdminOrReadOnly
from .serializers import (
    AssistantMessageSerializer,
    EligibilityInputSerializer,
    RegisterSerializer,
    SavedSchemeSerializer,
    SchemeAssessmentSerializer,
    SchemeSerializer,
    UserSerializer,
)
from .services import assistant_reply, build_profile_report, generate_llm_reply, seed_default_schemes, scheme_matches_profile


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = "admin" if user.is_staff else "user"
        token["name"] = user.get_full_name().strip() or user.username
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class SchemeViewSet(viewsets.ModelViewSet):
    queryset = Scheme.objects.all()
    serializer_class = SchemeSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        seed_default_schemes()
        return Scheme.objects.filter(is_active=True)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def saved_schemes(request):
    from .models import SavedScheme

    seed_default_schemes()

    if request.method == "GET":
        saved = SavedScheme.objects.filter(user=request.user).select_related("scheme")
        return Response(SavedSchemeSerializer(saved, many=True).data)

    scheme_id = request.data.get("scheme_id")
    if not scheme_id:
        return Response({"message": "scheme_id is required"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        scheme = Scheme.objects.get(id=scheme_id, is_active=True)
    except Scheme.DoesNotExist:
        return Response({"message": "Scheme not found"}, status=status.HTTP_404_NOT_FOUND)

    saved_scheme, _ = SavedScheme.objects.get_or_create(user=request.user, scheme=scheme)
    return Response(SavedSchemeSerializer(saved_scheme).data, status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def remove_saved_scheme(request, scheme_id):
    from .models import SavedScheme

    deleted, _ = SavedScheme.objects.filter(user=request.user, scheme_id=scheme_id).delete()
    if not deleted:
        return Response({"message": "Saved scheme not found"}, status=status.HTTP_404_NOT_FOUND)
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    try:
        seed_default_schemes()
        return Response(
            {
                "message": "Sahayak API is running",
                "schemes": Scheme.objects.count(),
                "database": "ok",
            }
        )
    except (OperationalError, ProgrammingError):
        return Response(
            {
                "message": "Sahayak API is running, but database is not initialized.",
                "schemes": 0,
                "database": "unavailable",
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    return Response(
        {
            "message": "Account created successfully",
            "user": UserSerializer(user).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response(UserSerializer(request.user).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def dashboard(request):
    seed_default_schemes()
    schemes = Scheme.objects.filter(is_active=True)
    recommended = schemes.filter(is_recommended=True)[:3]
    recent_updates = schemes.order_by("-updated_at")[:3]
    saved_schemes_data = []

    if request.user.is_authenticated:
        from .models import SavedScheme

        saved_schemes = SavedScheme.objects.filter(user=request.user).select_related("scheme")
        saved_schemes_data = SavedSchemeSerializer(saved_schemes, many=True).data

    return Response(
        {
            "available_schemes": SchemeSerializer(schemes[:6], many=True).data,
            "recommended_schemes": SchemeSerializer(recommended, many=True).data,
            "saved_schemes": saved_schemes_data,
            "recent_updates": SchemeSerializer(recent_updates, many=True).data,
        }
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def check_eligibility(request):
    seed_default_schemes()
    serializer = EligibilityInputSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    profile = serializer.validated_data

    matches = []
    for scheme in Scheme.objects.filter(is_active=True):
        eligible, reasons = scheme_matches_profile(scheme, profile)
        if eligible:
            matches.append({"scheme": SchemeSerializer(scheme).data, "reasons": reasons})

    return Response(
        {
            "eligible": len(matches) > 0,
            "matched_schemes": matches,
            "message": "You are eligible for one or more schemes." if matches else "You are not eligible for the current scheme set.",
        }
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def eligibility_report(request):
    seed_default_schemes()
    serializer = EligibilityInputSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    profile = serializer.validated_data

    assessments = build_profile_report(profile)
    data = SchemeAssessmentSerializer(assessments, many=True).data

    return Response(
        {
            "profile": profile,
            "results": data,
            "top_match": data[0] if data else None,
        }
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def assistant_chat(request):
    seed_default_schemes()
    serializer = AssistantMessageSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    payload = serializer.validated_data

    profile = {
        "age": payload.get("age", 0),
        "annual_income": payload.get("annual_income", 0),
        "occupation": payload.get("occupation", ""),
        "category": payload.get("category", ""),
        "location": payload.get("location", ""),
        "gender": payload.get("gender", ""),
    }
    assessments = build_profile_report(profile)
    gemini_configured = bool(os.getenv("GEMINI_API_KEY"))
    llm_reply = generate_llm_reply(payload["message"], profile, assessments)

    if gemini_configured and not llm_reply:
        return Response(
            {
                "message": "Gemini did not return a valid response. Check that GEMINI_MODEL is enabled for your key and that the API key is active.",
                "suggested_scheme": None,
                "source": "gemini-error",
            },
            status=status.HTTP_502_BAD_GATEWAY,
        )

    reply_data = llm_reply or assistant_reply(payload["message"], profile, assessments)

    suggested_scheme = None
    if reply_data["suggested_scheme"]:
        suggested_scheme = SchemeAssessmentSerializer(reply_data["suggested_scheme"]).data

    return Response(
        {
            "message": reply_data["reply"],
            "suggested_scheme": suggested_scheme,
            "source": "llm" if llm_reply else "rules",
            "model_used": llm_reply.get("model_used") if llm_reply else None,
        }
    )
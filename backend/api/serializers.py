from django.contrib.auth.models import User
from rest_framework import serializers

from .models import SavedScheme, Scheme


class SchemeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Scheme
        fields = [
            "id",
            "name",
            "description",
            "benefit_amount",
            "eligibility_criteria",
            "required_documents",
            "official_url",
            "age_min",
            "age_max",
            "income_max",
            "occupations",
            "categories",
            "locations",
            "genders",
            "is_recommended",
            "is_active",
        ]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(choices=[("user", "user"), ("admin", "admin")], default="user", required=False)

    class Meta:
        model = User
        fields = ["username", "email", "password", "role"]

    def validate(self, attrs):
        if attrs.get("role") == "admin":
            raise serializers.ValidationError({"role": "Admin accounts are created by the system administrator."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("role", None)
        return User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
        )


class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "email", "name", "role", "is_staff"]

    def get_role(self, user):
        return "admin" if user.is_staff else "user"

    def get_name(self, user):
        full_name = user.get_full_name().strip()
        return full_name or user.username


class EligibilityInputSerializer(serializers.Serializer):
    age = serializers.IntegerField(min_value=0, max_value=120)
    annual_income = serializers.IntegerField(min_value=0)
    occupation = serializers.CharField(max_length=120)
    category = serializers.CharField(max_length=120)
    location = serializers.CharField(max_length=120)
    gender = serializers.CharField(max_length=120)


class AssistantMessageSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=500)
    age = serializers.IntegerField(min_value=0, max_value=120, required=False)
    annual_income = serializers.IntegerField(min_value=0, required=False)
    occupation = serializers.CharField(max_length=120, required=False)
    category = serializers.CharField(max_length=120, required=False)
    location = serializers.CharField(max_length=120, required=False)
    gender = serializers.CharField(max_length=120, required=False)


class DocumentTrackerSerializer(serializers.Serializer):
    status = serializers.CharField()
    summary = serializers.CharField()
    documents = serializers.ListField(child=serializers.DictField())


class SchemeAssessmentSerializer(serializers.Serializer):
    eligible = serializers.BooleanField()
    match_score = serializers.IntegerField()
    reasons = serializers.ListField(child=serializers.CharField())
    readiness = serializers.CharField()
    document_tracker = DocumentTrackerSerializer()
    scheme = SchemeSerializer()


class SavedSchemeSerializer(serializers.ModelSerializer):
    scheme = SchemeSerializer()

    class Meta:
        model = SavedScheme
        fields = ["id", "scheme", "created_at"]
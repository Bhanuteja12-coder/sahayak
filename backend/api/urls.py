from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AssistantMessageSerializer,
    CustomTokenObtainPairView,
    SchemeViewSet,
    assistant_chat,
    check_eligibility,
    dashboard,
    eligibility_report,
    health,
    me,
    remove_saved_scheme,
    register,
    saved_schemes,
)

router = DefaultRouter()
router.register(r"schemes", SchemeViewSet, basename="scheme")

urlpatterns = [
    path("", health),
    path("dashboard/", dashboard),
    path("auth/register/", register),
    path("auth/login/", CustomTokenObtainPairView.as_view()),
    path("auth/me/", me),
    path("eligibility/check/", check_eligibility),
    path("eligibility/report/", eligibility_report),
    path("assistant/chat/", assistant_chat),
    path("saved-schemes/", saved_schemes),
    path("saved-schemes/<int:scheme_id>/", remove_saved_scheme),
]

urlpatterns += router.urls
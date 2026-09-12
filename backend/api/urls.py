from django.urls import path

from . import views

urlpatterns = [
    path("api/health", views.health),
    path("api/rbps", views.rbp_index),
    path("api/rbps/<str:rbp_name>", views.rbp_detail),
    path(
        "api/rbps/<str:rbp_name>/families/<str:accession>",
        views.family_detail,
    ),
]

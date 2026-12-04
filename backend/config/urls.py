from django.urls import include, path, re_path

from api import views

urlpatterns = [
    path("", include("api.urls")),
    # SPA fallback: every non-/api path returns the built index.html so
    # react-router (BrowserRouter) can handle it. Unknown /api/* paths are
    # excluded so they still 404 instead of returning HTML.
    re_path(r"^(?!api/).*$", views.spa),
]

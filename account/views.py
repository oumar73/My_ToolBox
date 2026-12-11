from django.contrib.auth import login
from django.contrib.auth.forms import AuthenticationForm
from django.contrib.auth.views import LoginView, LogoutView
from django.shortcuts import redirect, render

from .forms import SignUpForm


class AccountLoginView(LoginView):
    template_name = "account/login.html"
    authentication_form = AuthenticationForm
    redirect_authenticated_user = True


def signup_view(request):
    if request.user.is_authenticated:
        return redirect("home")

    form = SignUpForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        user = form.save()
        login(request, user)
        return redirect("home")

    return render(request, "account/signup.html", {"form": form})


class AccountLogoutView(LogoutView):
    template_name = "account/logout.html"

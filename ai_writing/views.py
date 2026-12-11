from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render

from chat.views import client
from .models import Category, ContentGeneration, ContentType, Tone
from .forms import ContentGenerationForm
# Create your views here.


@login_required
def generateur_contenu_view(request):
    """Affiche le générateur et lance une génération IA lors d'un POST."""
    if request.method == "POST":
        # Supprime un ancien résultat pour éviter de sauvegarder une génération obsolète.
        request.session.pop("pending_generation", None)
        form = ContentGenerationForm(request.POST)

        # Le formulaire vérifie les champs obligatoires et les règles du modèle.
        if not form.is_valid():
            return JsonResponse({"errors": form.errors.get_json_data()}, status=400)

        # Récupère les objets validés plutôt que les simples identifiants envoyés par le navigateur.
        category = form.cleaned_data["category"]
        content_type = form.cleaned_data["content_type"]
        tone = form.cleaned_data["tone"]

        # Vérifie que le type et le ton appartiennent bien à la catégorie choisie.
        valid_content_type = category.content_types.filter(
            content_type=content_type,
        ).exists()
        valid_tone = category.tones.filter(tone=tone).exists()

        if not valid_content_type or not valid_tone:
            return JsonResponse(
                {
                    "error": (
                        "Le type de contenu et le ton doivent correspondre "
                        "à la catégorie choisie."
                    )
                },
                status=400,
            )

        # Construit les consignes envoyées à Gemini à partir des données du formulaire.
        prompt = (
            "Génère un contenu en respectant strictement les paramètres suivants.\n"
            "Pour la langue du résultat, applique ces règles dans cet ordre :\n"
            "1. Si les instructions demandent explicitement une langue, utilise cette langue.\n"
            "2. Sinon, détecte la langue dominante des instructions et réponds dans cette langue.\n"
            "3. N'impose jamais le français si une autre langue est demandée ou détectée.\n\n"
            f"Catégorie : {category.name}\n"
            f"Type de contenu : {content_type.name}\n"
            f"Ton : {tone.name}\n"
            f"Nombre maximal de mots : {form.cleaned_data['max_words']}\n"
            f"Instructions : {form.cleaned_data['instructions']}\n\n"
            "Retourne uniquement le contenu final, sans expliquer ta démarche."
        )

        try:
            # Appelle Gemini uniquement après la validation complète des données.
            response = client.models.generate_content(
                model="gemini-flash-lite-latest",
                contents=prompt,
            )
        except Exception:
            return JsonResponse(
                {"error": "La génération du contenu a échoué. Veuillez réessayer."},
                status=500,
            )

        # Conserve temporairement les données côté serveur, sans encore créer d'historique.
        request.session["pending_generation"] = {
            "category_id": category.id,
            "content_type_id": content_type.id,
            "tone_id": tone.id,
            "instructions": form.cleaned_data["instructions"],
            "max_words": form.cleaned_data["max_words"],
            "result_ai": response.text,
        }
        # Le JavaScript affiche cette réponse et active le bouton de sauvegarde.
        return JsonResponse({"answer": response.text})
    
    else:
        # Lors de l'ouverture normale de la page, seules les catégories sont chargées.
        form = ContentGenerationForm()
        categories = Category.objects.order_by("name")
    return render(request, "ai_writing/generateur_contenu.html",{
        "form": form,
        "categories": categories,
    })


@login_required
def get_category_options(request, category_id):
    """Renvoie en JSON les types et tons disponibles pour une catégorie."""
    # Renvoie une erreur 404 si la catégorie demandée n'existe pas.
    category = get_object_or_404(Category, id=category_id)

    # Ces requêtes utilisent les tables de liaison catégorie-type et catégorie-ton.
    content_types = ContentType.objects.filter(
        categories__category=category,
    ).values("id", "name")
    tones = Tone.objects.filter(
        categories__category=category,
    ).values("id", "name")

    return JsonResponse({
        "content_types": list(content_types),
        "tones": list(tones),
    })


@login_required
def historique_generation_content_view(request):
    """Affiche l'historique des contenus générés par l'utilisateur connecté."""
    generations = ContentGeneration.objects.filter(
        user=request.user,
    ).order_by("-created_at")

    return render(
        request,
        "ai_writing/historique_generation_content.html",
        {"generations": generations},
    )


@login_required
def delete_generation(request, generation_id):
    """Supprime une sauvegarde appartenant à l'utilisateur connecté."""
    if request.method != "POST":
        return JsonResponse({"error": "Méthode non autorisée."}, status=405)

    generation = get_object_or_404(
        ContentGeneration,
        id=generation_id,
        user=request.user,
    )
    generation.delete()
    if request.headers.get("X-Requested-With") == "XMLHttpRequest":
        return JsonResponse({"message": "Sauvegarde supprimée."})
    return redirect("historique_generation_content")


@login_required
def save_generation(request):
    """Enregistre dans l'historique la génération confirmée par l'utilisateur."""
    if request.method != "POST":
        return JsonResponse({"error": "Méthode non autorisée."}, status=405)

    # La session contient uniquement une génération qui a réussi auparavant.
    pending_generation = request.session.get("pending_generation")
    if not pending_generation:
        return JsonResponse({"error": "Aucun résultat à sauvegarder."}, status=400)

    # Recharge les objets depuis la base à partir des identifiants de la session.
    category = get_object_or_404(Category, id=pending_generation["category_id"])
    content_type = get_object_or_404(
        ContentType,
        id=pending_generation["content_type_id"],
    )
    tone = get_object_or_404(Tone, id=pending_generation["tone_id"])

    # Contrôle une dernière fois les relations avant d'écrire dans l'historique.
    if not (
        category.content_types.filter(content_type=content_type).exists()
        and category.tones.filter(tone=tone).exists()
    ):
        return JsonResponse({"error": "Les options ne correspondent plus à la catégorie."}, status=400)

    # Crée l'historique seulement après le clic de l'utilisateur sur le bouton.
    ContentGeneration.objects.create(
        user=request.user,
        category=category,
        content_type=content_type,
        tone=tone,
        instructions=pending_generation["instructions"],
        max_words=pending_generation["max_words"],
        result_ai=pending_generation["result_ai"],
    )
    # Empêche une seconde sauvegarde du même résultat.
    request.session.pop("pending_generation")
    return JsonResponse({"message": "Contenu sauvegardé dans l'historique."})
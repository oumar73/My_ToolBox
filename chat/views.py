from django.shortcuts import get_object_or_404, render
from django.contrib.auth.decorators import login_required
import json
# import traceback
from django.http import JsonResponse
# l'importation de la bibliotheque de google
from google import genai
# limportation des models conversation et message
from .models import Conversation, Message
# l'importation de la cle api de genai
import os

cle_api = os.getenv('cle_api_google_genai');
client = genai.Client(api_key=cle_api)

# Create your views here.
@login_required
def chat_view(request):
    if request.method == "POST":
        # recuperation de la question et de l'id de la conversation
        data=json.loads(request.body)
        question=data.get("question")
        conversation_id=data.get("conversation_id")
        # si l'id de la conversation est present on recupere la conversation sinon on en cree une nouvelle
        if conversation_id:
            conversation = get_object_or_404(
                Conversation,
                id=conversation_id,
                user=request.user,
            )
            
        else:
            # generation d'un titre par l'ia
            # prompt du titre
            title_prompt = (
                "Génère un titre court et professionnel pour cette conversation. "
                "Le titre doit contenir EXACTEMENT 3 à 4 mots et être très explicatif. "
                "Sois concis, clair et formel. "
                "Réponds UNIQUEMENT par le titre, sans texte supplémentaire.\n\n"
                f"Question : {question}"
            )
            try:
                reponse_titre=client.models.generate_content(model="gemini-flash-lite-latest",contents=title_prompt)
                titre_generer=reponse_titre.text.strip()[:200]
            except Exception as e:
                titre_generer=question[:50]
            conversation = Conversation.objects.create(
                user=request.user,
                titre=titre_generer,
            )
        # sauvegarde de la question dans la base de donnees
        Message.objects.create(conversation=conversation,contenu=question, role="user")
        messages = Message.objects.filter(conversation=conversation
        ).order_by("-heure")[:20]
        messages = reversed(messages)
        historique = []
        
        for message in messages:
            historique.append({
                "role": "user" if message.role == "user" else "model",
                "parts": [
                    {
                        "text": message.contenu
                    }
                ]
            })
        # recuperation de la reponse de l'ia si reussi sinon on renvoie une erreur
        try:
            response=client.models.generate_content(model="gemini-flash-lite-latest", contents=historique)
            answer=response.text
        except Exception as e:
            # renvoie de l'erreur a js
            return JsonResponse({"error": "Une erreur s'est produite lors de la génération de la réponse, veillez réessayer"}, status=500)
        # sauvegarde de la reponse dans la base de donnees
        Message.objects.create(conversation=conversation,contenu=answer, role="ai")
        return JsonResponse({"answer": answer, "conversation_id": conversation.id})
    return render(request, "chat/chat.html")

# vue pour recuperer les conversations et les messages
@login_required
def conversations_view(request):
    conversation = Conversation.objects.filter(user=request.user).order_by(
        "-est_epingler", "-date"
    )
    data=[{"id": conv.id, "titre": conv.titre, "date": conv.date, "est_epingler":conv.est_epingler} for conv in conversation]
    return JsonResponse({"conversations": data})
# vue pour recuperer les messages d'une conversation
@login_required
def get_messages_view(request, conversation_id):
    # recuperation de la conversation et des messages de la conversation trier par heure d'envoie
    conversation = get_object_or_404(
        Conversation,
        id=conversation_id,
        user=request.user,
    )
    messages=Message.objects.filter(conversation=conversation).order_by("heure")
    # preparation des messages pour les envoyer a js
    data=[{"contenu": msg.contenu, "role": msg.role} for msg in messages]
    # retourne les messages en json a js
    return JsonResponse({"messages": data})

# vue permettant de supprimer une conversation 
@login_required
def supprimer_conversation(request, conversation_id):
    if request.method=="DELETE":
        conversation = get_object_or_404(
            Conversation,
            id=conversation_id,
            user=request.user,
        )
        conversation.delete()
        return JsonResponse({"succes":True})
    return JsonResponse({"succes":False}, status=400)

# vue permetant d'epingler une conversation
@login_required
def epingler_conversation(request, conversation_id):
    if request.method=="PATCH":
        conversation = get_object_or_404(
            Conversation,
            id=conversation_id,
            user=request.user,
        )
        conversation.est_epingler= not conversation.est_epingler
        conversation.save()
        return JsonResponse({"succes":True,"est_epingler":conversation.est_epingler})
    return JsonResponse({"succes":False})
# vue permettant de modifier le titre d'une conversation
@login_required
def modifier_titre_conversation(request, conversation_id):
    if request.method=="PATCH":
        data=json.loads(request.body)
        nouveau_titre=data.get("titre","").strip()
        if not nouveau_titre:
            return JsonResponse({"succes":False})
        conversation = get_object_or_404(
            Conversation,
            id=conversation_id,
            user=request.user,
        )
        conversation.titre=nouveau_titre
        conversation.save()
        return JsonResponse({"succes":True,"titre":conversation.titre})
    return JsonResponse({"succes":False}, status=400)

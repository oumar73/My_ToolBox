# from django.contrib import admin
from django.urls import path
from . import views
urlpatterns = [
    # path('admin/', admin.site.urls),
    path("",views.chat_view, name="chat"),
    path("conversations/", views.conversations_view,),
    path("messages/<int:conversation_id>/", views.get_messages_view),
    path("supprimer/<int:conversation_id>",views.supprimer_conversation),
    path("epingler/<int:conversation_id>",views.epingler_conversation),
    path("modifier_titre/<int:conversation_id>",views.modifier_titre_conversation),
]
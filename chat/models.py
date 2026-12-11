from django.db import models
from django.contrib.auth.models import User
# Create your models here.
# modele pour les conversations
class Conversation(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="conversations",
        null=True,
        blank=True,
    )
    titre=models.CharField(max_length=200)
    date=models.DateTimeField(auto_now_add=True)
    est_epingler=models.BooleanField(default=False)

    def __str__(self):
        return self.titre
class Message(models.Model):
    conversation=models.ForeignKey(Conversation,on_delete=models.CASCADE)
    contenu=models.TextField()
    role=models.CharField(max_length=10)
    heure=models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.role}: {self.contenu[:50]}..."
# models images : pour que je puisse envoyer des images a l'ia
class Image(models.Model):
    message=models.ForeignKey(Message, on_delete=models.CASCADE,related_name="images")
    images=models.ImageField(upload_to="conversations/%Y/%m/%d/")
    date_uploade=models.DateField(auto_now_add=True)

    def __str__(self):
        return f"Images pour message : {self.message.id}"
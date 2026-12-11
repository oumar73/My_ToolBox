from django.db import models
from django.contrib.auth.models import User
# Create your models here.
# les models pour le fonctionnement du générateur de contenue
# Catégorie du contenu généré comme la technologie, la santé, l'éducation, etc.
# Catégorie du contenu
class Category(models.Model):
    name = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
# type de contenu par exemple : email, demande officielle , attestation
class ContentType(models.Model):
    name = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
# sert à lier un type de contenu à une catégorie
class CategoryContentType(models.Model):
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='content_types')
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE, related_name='categories')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('category', 'content_type')

    def __str__(self):
        return f"{self.category.name} - {self.content_type.name}"
# table pour ajouter le ton
class Tone(models.Model):
    name = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name    
# un ton appartient à une catégorie.
class CategoryTone(models.Model):
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='tones')
    tone = models.ForeignKey(Tone, on_delete=models.CASCADE, related_name='categories')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('category', 'tone')

    def __str__(self):
        return f"{self.category.name} - {self.tone.name}"
from django.core.validators import MinValueValidator, MaxValueValidator
# la table historique qui permet de sauvegarder un contenu generer par l'ia
class ContentGeneration(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='generated_contents')
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='generated_contents')
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE, related_name='generated_contents')
    tone = models.ForeignKey(Tone, on_delete=models.CASCADE, related_name='generated_contents')
    instructions = models.TextField()
    max_words = models.PositiveIntegerField(
        default=300,
        validators=[
            MinValueValidator(50), MaxValueValidator(1000)
        ],
    )
    result_ai = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.category.name} - {self.content_type.name} - {self.tone.name}"
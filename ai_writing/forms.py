from django import forms

from .models import Category, ContentGeneration, ContentType, Tone


class ContentGenerationForm(forms.ModelForm):
	class Meta:
		model = ContentGeneration
		fields = ["category", "content_type", "tone", "instructions", "max_words"]
		labels = {
			"category": "Catégorie",
			"content_type": "Type de contenu",
			"tone": "Ton",
			"instructions": "Instructions",
			"max_words": "Nombre maximal de mots",
		}
		help_texts = {
			"category": "La catégorie détermine les types et les tons disponibles.",
			"instructions": "Décrivez le contenu que vous souhaitez obtenir.",
			"max_words": "Choisissez une valeur entre 50 et 1 000 mots.",
		}
		widgets = {
			"category": forms.Select(attrs={"class": "form-control", "id": "id_category"}),
			"content_type": forms.Select(attrs={"class": "form-control", "id": "id_content_type"}),
			"tone": forms.Select(attrs={"class": "form-control", "id": "id_tone"}),
			"instructions": forms.Textarea(
				attrs={
					"class": "form-control",
					"placeholder": "Décrivez le contenu à générer...",
					"rows": 7,
				}
			),
			"max_words": forms.NumberInput(
				attrs={"class": "form-control", "min": 50, "max": 1000}
			),
		}

	def __init__(self, *args, **kwargs):
		super().__init__(*args, **kwargs)
		self.fields["category"].queryset = Category.objects.order_by("name")
		self.fields["content_type"].queryset = ContentType.objects.order_by("name")
		self.fields["tone"].queryset = Tone.objects.order_by("name")

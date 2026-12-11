from django.urls import path

from . import views


urlpatterns = [
	path(
		"generateur-contenu/",
		views.generateur_contenu_view,
		name="generateur_contenu",
	),
	path(
		"categories/<int:category_id>/options/",
		views.get_category_options,
		name="category_options",
	),
	path(
		"historique-generation-content/",
		views.historique_generation_content_view,
		name="historique_generation_content",
	),
	path(
		"historique-generation-content/<int:generation_id>/delete/",
		views.delete_generation,
		name="delete_generation",
	),
	path(
		"generateur-contenu/save/",
		views.save_generation,
		name="save_generation",
	),
]
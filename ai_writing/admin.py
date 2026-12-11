from django.contrib import admin

# Register your models here.
from .models import Category, ContentType, CategoryContentType, Tone, CategoryTone, ContentGeneration
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'created_at')
    search_fields = ('name',)


class ContentTypeAdmin(admin.ModelAdmin):
    list_display = ('name', 'created_at')
    search_fields = ('name',)


class CategoryContentTypeAdmin(admin.ModelAdmin):
    list_display = ('category', 'content_type', 'created_at')
    search_fields = ('category__name', 'content_type__name')

    
class ToneAdmin(admin.ModelAdmin):
    list_display = ('name', 'created_at')
    search_fields = ('name',)

class CategoryToneAdmin(admin.ModelAdmin):
    list_display = ('category', 'tone', 'created_at')
    search_fields = ('category__name', 'tone__name')

class ContentGenerationAdmin(admin.ModelAdmin):
    list_display = ('user', 'category', 'content_type', 'tone', 'max_words', 'created_at')
    search_fields = ('user__username', 'category__name', 'content_type__name', 'tone__name')

admin.site.register(Category, CategoryAdmin)
admin.site.register(ContentType, ContentTypeAdmin)
admin.site.register(CategoryContentType, CategoryContentTypeAdmin)
admin.site.register(Tone, ToneAdmin)
admin.site.register(CategoryTone, CategoryToneAdmin)
admin.site.register(ContentGeneration, ContentGenerationAdmin)
from django.contrib import admin

from .models import Scheme


@admin.register(Scheme)
class SchemeAdmin(admin.ModelAdmin):
	list_display = ("name", "benefit_amount", "is_recommended", "is_active", "updated_at")
	list_filter = ("is_recommended", "is_active", "categories", "locations")
	search_fields = ("name", "description", "eligibility_criteria")
	ordering = ("-is_recommended", "name")

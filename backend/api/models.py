from django.db import models
from django.contrib.auth.models import User


class Scheme(models.Model):
	name = models.CharField(max_length=200)
	description = models.TextField()
	benefit_amount = models.CharField(max_length=120)
	eligibility_criteria = models.TextField()
	required_documents = models.TextField()
	official_url = models.URLField()
	age_min = models.PositiveIntegerField(default=0)
	age_max = models.PositiveIntegerField(default=120)
	income_max = models.PositiveIntegerField(default=0)
	occupations = models.CharField(max_length=255, blank=True)
	categories = models.CharField(max_length=255, blank=True)
	locations = models.CharField(max_length=255, blank=True)
	genders = models.CharField(max_length=255, blank=True)
	is_recommended = models.BooleanField(default=False)
	is_active = models.BooleanField(default=True)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		ordering = ["-is_recommended", "name"]

	def __str__(self):
		return self.name


class SavedScheme(models.Model):
	user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="saved_schemes")
	scheme = models.ForeignKey(Scheme, on_delete=models.CASCADE, related_name="saved_by_users")
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		constraints = [
			models.UniqueConstraint(fields=["user", "scheme"], name="unique_saved_scheme_per_user"),
		]
		ordering = ["-created_at"]

	def __str__(self):
		return f"{self.user.username} -> {self.scheme.name}"

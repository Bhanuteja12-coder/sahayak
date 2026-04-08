from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from unittest.mock import patch

from .models import SavedScheme, Scheme
from .services import seed_default_schemes


class ApiSmokeTest(TestCase):
	def setUp(self):
		self.client = APIClient()

	def test_health_endpoint(self):
		response = self.client.get("/api/")
		self.assertEqual(response.status_code, 200)
		self.assertIn("schemes", response.data)

	def test_registration(self):
		response = self.client.post(
			"/api/auth/register/",
			{"username": "demo", "email": "demo@example.com", "password": "password123"},
			format="json",
		)
		self.assertEqual(response.status_code, 201)

		user = User.objects.get(username="demo")
		self.assertTrue(user.check_password("password123"))

	def test_eligibility_report(self):
		response = self.client.post(
			"/api/eligibility/report/",
			{
				"age": 21,
				"annual_income": 250000,
				"occupation": "student",
				"category": "general",
				"location": "urban",
				"gender": "female",
			},
			format="json",
		)
		self.assertEqual(response.status_code, 200)
		self.assertIn("results", response.data)
		self.assertTrue(response.data["results"])

	def test_assistant_chat(self):
		with patch(
			"api.views.generate_llm_reply",
			return_value={
				"reply": "Use the National Scholarship Portal and prepare your income certificate, mark sheets, and bank account details.",
				"follow_up": "",
				"suggested_scheme": None,
				"model_used": "gemini-3-flash-preview",
			},
		):
			response = self.client.post(
				"/api/assistant/chat/",
				{
					"message": "What documents do I need?",
					"age": 21,
					"annual_income": 250000,
					"occupation": "student",
					"category": "general",
					"location": "urban",
					"gender": "female",
				},
				format="json",
			)

		self.assertEqual(response.status_code, 200)
		self.assertEqual(response.data["source"], "llm")
		self.assertIn("message", response.data)

	def test_saved_schemes_flow(self):
		user = User.objects.create_user(username="saved-user", password="password123")
		self.client.force_authenticate(user=user)

		seed_default_schemes()

		scheme = Scheme.objects.first()
		self.assertIsNotNone(scheme)

		save_response = self.client.post(
			"/api/saved-schemes/",
			{"scheme_id": scheme.id},
			format="json",
		)
		self.assertEqual(save_response.status_code, 201)
		self.assertEqual(SavedScheme.objects.filter(user=user, scheme=scheme).count(), 1)

		list_response = self.client.get("/api/saved-schemes/")
		self.assertEqual(list_response.status_code, 200)
		self.assertEqual(len(list_response.data), 1)

		delete_response = self.client.delete(f"/api/saved-schemes/{scheme.id}/")
		self.assertEqual(delete_response.status_code, 204)
		self.assertEqual(SavedScheme.objects.filter(user=user, scheme=scheme).count(), 0)

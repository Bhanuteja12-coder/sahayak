export const defaultSchemes = [
  {
    id: 1,
    name: "PM Kisan Samman Nidhi",
    description: "Income support for eligible farmer families with direct benefit transfer.",
    benefit_amount: "₹6,000 per year",
    eligibility_criteria: "Small and marginal farmer families with cultivable land and valid records.",
    required_documents: "Aadhaar card, land records, bank passbook, mobile number",
    official_url: "https://pmkisan.gov.in/",
    is_recommended: true,
  },
  {
    id: 2,
    name: "National Scholarship Portal",
    description: "Scholarship support for students from eligible families across India.",
    benefit_amount: "Varies by scheme",
    eligibility_criteria: "Students enrolled in recognized institutions with required income and category limits.",
    required_documents: "Mark sheets, income certificate, bank account, admission proof, caste certificate",
    official_url: "https://scholarships.gov.in/",
    is_recommended: true,
  },
  {
    id: 3,
    name: "Pradhan Mantri Awas Yojana",
    description: "Housing assistance for families seeking affordable home ownership.",
    benefit_amount: "Subsidy up to scheme norms",
    eligibility_criteria: "Households meeting income and property ownership norms.",
    required_documents: "Aadhaar card, income proof, address proof, bank passbook, property papers",
    official_url: "https://pmaymis.gov.in/",
  },
];

export const defaultDashboard = {
  available_schemes: defaultSchemes,
  recommended_schemes: defaultSchemes.filter((scheme) => scheme.is_recommended),
  saved_schemes: [],
  recent_updates: defaultSchemes.slice(0, 2),
};
-- HU002: version 1.0.0 of the informed consent, with the four sections RF-07 requires, in es
-- and en. Open question of the spec: the final legal text must be validated by a legal adviser
-- (Ley 1581 de 2012); a new version replaces this one and patients accept it again (CA-04).
insert into public.consent_versions (version, body, published_at) values (
  '1.0.0',
  jsonb_build_object(
    'noDiagnosis', jsonb_build_object(
      'es', 'NeuroFit IA hace una medición automatizada de tu salud cognitiva. El resultado no es un diagnóstico médico ni neuropsicológico y no sustituye la valoración de un profesional de la salud.',
      'en', 'NeuroFit IA makes an automated measurement of your cognitive health. The result is not a medical or neuropsychological diagnosis and does not replace an assessment by a health professional.'
    ),
    'dataUse', jsonb_build_object(
      'es', 'Recogemos tus datos de cuenta, tus respuestas a la evaluación y los resultados que se calculan con ellas. Los usamos solo para darte tu resultado y tus recomendaciones, y para que el evaluador asignado pueda acompañarte. No los vendemos ni los cedemos con fines comerciales.',
      'en', 'We collect your account details, your answers to the assessment and the results calculated from them. We use them only to give you your result and recommendations, and so that your assigned evaluator can support you. We do not sell them or share them for commercial purposes.'
    ),
    'aiProvider', jsonb_build_object(
      'es', 'Parte de la evaluación puede hacerse en conversación con un asistente de inteligencia artificial. Para ello, tus mensajes se envían a un proveedor externo de IA que los procesa por cuenta nuestra, sin usarlos para entrenar sus modelos.',
      'en', 'Part of the assessment may be done in a conversation with an artificial intelligence assistant. To do so, your messages are sent to an external AI provider that processes them on our behalf, without using them to train its models.'
    ),
    'rights', jsonb_build_object(
      'es', 'Puedes consultar, descargar y pedir que se eliminen tus datos en cualquier momento desde tu perfil, y retirar este consentimiento. Tratamos tus datos según la Ley 1581 de 2012 de protección de datos personales.',
      'en', 'You can view, download and ask for your data to be deleted at any time from your profile, and withdraw this consent. We process your data under Colombian Law 1581 of 2012 on personal data protection.'
    )
  ),
  '2026-11-23T00:00:00Z'
)
on conflict (version) do nothing;

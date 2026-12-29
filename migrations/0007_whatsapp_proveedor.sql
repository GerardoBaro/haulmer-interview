-- Número de WhatsApp en formato internacional, solo dígitos. Vacío si no se ha guardado.
ALTER TABLE suppliers ADD COLUMN phone TEXT NOT NULL DEFAULT '';

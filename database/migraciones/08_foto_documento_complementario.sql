-- Guarda de forma privada la imagen opcional del documento complementario.
ALTER TABLE beneficiario_ayuda_ficha
  ADD COLUMN IF NOT EXISTS foto_documento_complementario TEXT;
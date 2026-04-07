
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'uq_kronos_carrier_mode'
  ) THEN
    ALTER TABLE public.kronos_prompt_modules
    ADD CONSTRAINT uq_kronos_carrier_mode UNIQUE (carrier, mode);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_catalog_company_item_state 
ON public.xactimate_catalog_items (company_id, item_name, state);
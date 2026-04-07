
-- Grant to anon role as well for PostgREST schema discovery
GRANT EXECUTE ON FUNCTION public.set_admin_pin(text) TO anon;
GRANT EXECUTE ON FUNCTION public.verify_admin_pin(text) TO anon;
GRANT EXECUTE ON FUNCTION public.unlock_admin_account(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.transfer_master_admin(uuid) TO anon;

-- Reload schema cache
NOTIFY pgrst, 'reload schema';

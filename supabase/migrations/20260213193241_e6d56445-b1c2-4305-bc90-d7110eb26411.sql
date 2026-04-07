
-- Grant execute on all the new functions to authenticated users
GRANT EXECUTE ON FUNCTION public.set_admin_pin(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_admin_pin(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unlock_admin_account(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_master_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_master_admin(uuid) TO authenticated;

-- Also grant to anon for completeness (though not needed)
GRANT EXECUTE ON FUNCTION public.is_master_admin(uuid) TO anon;

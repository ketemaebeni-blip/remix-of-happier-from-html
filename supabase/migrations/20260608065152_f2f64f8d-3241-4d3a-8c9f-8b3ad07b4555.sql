
-- Hide updated_by column from public/authenticated SELECT (column-level grants)
REVOKE SELECT ON public.cake_availability FROM anon, authenticated;
GRANT SELECT (cake_id, available, updated_at) ON public.cake_availability TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.cake_availability TO authenticated;

REVOKE SELECT ON public.cake_overrides FROM anon, authenticated;
GRANT SELECT (cake_id, name, category, price, image_url, updated_at) ON public.cake_overrides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.cake_overrides TO authenticated;

-- Lock down has_role: only authenticated (needed by RLS) and service_role may execute
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

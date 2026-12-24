import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let _client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
	if (_client) return _client;
	const url = process.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
	const key =
		process.env.SUPABASE_SERVICE_ROLE_KEY ||
		process.env.SUPABASE_ANON_KEY ||
		process.env.PUBLIC_SUPABASE_ANON_KEY;

	if (!url || !key) {
		throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY / PUBLIC_SUPABASE_ANON_KEY');
	}

	_client = createClient(url, key, {
		auth: { persistSession: false, autoRefreshToken: false }
	});
	return _client;
}

export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
	get(_target, prop, receiver) {
		const client = getClient();
		const value = Reflect.get(client, prop, client);
		return typeof value === 'function' ? value.bind(client) : value;
	}
});

export async function getDefaultUser() {
	const { data } = await supabase.from('users').select('*').limit(1).maybeSingle();
	return data;
}

// ============================================================================
// SSEVP — Configuração do armazenamento de fotos de perfil
// ============================================================================
//
// Deixe os campos vazios para guardar a foto apenas neste navegador
// (IndexedDB). Para a foto ficar guardada NO SERVIDOR e aparecer em qualquer
// dispositivo, preencha com os dados do seu projeto Supabase:
//
//   1. Crie um projeto em https://supabase.com
//   2. Em "Storage", crie um bucket público chamado "avatars"
//   3. Em "Project Settings > API", copie:
//        - Project URL          -> supabaseUrl
//        - anon public API key  -> supabaseAnonKey
//   4. No SQL Editor do Supabase, execute:
//
//        insert into storage.buckets (id, name, public)
//        values ('avatars', 'avatars', true)
//        on conflict (id) do nothing;
//
//        create policy "ssevp_upload_avatars"
//          on storage.objects for insert to anon
//          with check (bucket_id = 'avatars');
//
//        create policy "ssevp_update_avatars"
//          on storage.objects for update to anon
//          using (bucket_id = 'avatars')
//          with check (bucket_id = 'avatars');
//
//        create policy "ssevp_read_avatars"
//          on storage.objects for select to anon
//          using (bucket_id = 'avatars');
//
//        create policy "ssevp_delete_avatars"
//          on storage.objects for delete to anon
//          using (bucket_id = 'avatars');
//
// Nota: a chave "anon" é pública por natureza. Estas políticas permitem
// upload/leitura de avatares; não servem para dados sensíveis.
// ============================================================================

window.SSEVP_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  bucket: 'avatars'
}

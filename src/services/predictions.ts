import { supabase } from '@/services/supabase';

export async function savePrediction(raceId: string, driverId: string): Promise<void> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;

  if (!sessionData.session) {
    const { error: signInError } = await supabase.auth.signInAnonymously();
    if (signInError) throw signInError;
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) {
    throw new Error('Aanmelden voor een voorspelling is mislukt.');
  }

  const { error } = await supabase.from('predictions').upsert(
    {
      race_id: raceId,
      driver_id: driverId,
      user_id: userData.user.id,
    },
    { onConflict: 'race_id,user_id' },
  );

  if (error) throw error;
}

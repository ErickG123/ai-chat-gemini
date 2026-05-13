-- Criação da tabela de Chats
CREATE TABLE public.chats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Criação da tabela de Mensagens
CREATE TABLE public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_id UUID REFERENCES public.chats(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitando Row Level Security (Segurança)
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Políticas de segurança (O usuário só pode ver/inserir dados dele mesmo)
CREATE POLICY "Usuários gerenciam seus próprios chats" 
ON public.chats FOR ALL 
USING (auth.uid() = user_id);

CREATE POLICY "Usuários gerenciam mensagens de seus chats" 
ON public.messages FOR ALL 
USING (
  EXISTS (SELECT 1 FROM public.chats WHERE id = chat_id AND user_id = auth.uid())
);

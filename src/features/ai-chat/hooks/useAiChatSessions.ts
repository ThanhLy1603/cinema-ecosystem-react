import {
   useMutation,
   useQuery,
   useQueryClient,
   type QueryClient,
   type UseMutationResult,
   type UseQueryResult,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { deleteAiChatSession, getAiChatSessionMessages, listAiChatSessions } from '@/api/ai/aiChatApi';
import { AI_CHAT_SESSIONS_KEY } from '@/lib/ai/aiQueryKeys';
import { getErrorMessage } from '@/lib/common/apiError';
import { useAiChatStore } from '@/stores/useAiChatStore';
import type { AiChatMessage, AiChatSession } from '@/types/ai/aiChat';
import { toChatMessage } from '../utils/chatMessages';

export interface AiChatSessionsController {
   aiChatSessions: AiChatSession[];
   isLoading: boolean;
   errorMessage: string | null;
   openingSessionId: number | null;
   deletingSessionId: number | null;
   openSession: (sessionId: number, onOpened: () => void) => void;
   deleteSession: (sessionId: number) => void;
}

function aiChatSessionsKey(ownerKey: string): readonly string[] {
   return [...AI_CHAT_SESSIONS_KEY, ownerKey];
}

async function loadSessionMessages(ownerKey: string, sessionId: number): Promise<boolean> {
   const aiChatMessages: AiChatMessage[] = await getAiChatSessionMessages(sessionId);
   if (useAiChatStore.getState().ownerKey !== ownerKey) {
      return false;
   }
   useAiChatStore.getState().loadSession(sessionId, aiChatMessages.map(toChatMessage));
   return true;
}

export function useRestoreLatestChatSession(isSignedIn: boolean): boolean {
   const queryClient: QueryClient = useQueryClient();
   const ownerKey: string = useAiChatStore((aiChatState) => aiChatState.ownerKey);
   const isRestoring: boolean = useAiChatStore((aiChatState) => aiChatState.isRestoring);

   useEffect((): void => {
      const { restoredOwnerKey, chatMessages, sessionId, markRestored, setRestoring } = useAiChatStore.getState();
      if (!isSignedIn || ownerKey === '' || restoredOwnerKey === ownerKey) {
         return;
      }
      markRestored(ownerKey);
      if (chatMessages.length > 0 || sessionId !== null) {
         return;
      }
      async function restoreLatestSession(): Promise<void> {
         const aiChatSessions: AiChatSession[] = await queryClient.fetchQuery<AiChatSession[]>({
            queryKey: aiChatSessionsKey(ownerKey),
            queryFn: listAiChatSessions,
         });
         const { chatMessages: currentChatMessages, sessionId: currentSessionId } = useAiChatStore.getState();
         if (aiChatSessions.length === 0 || currentChatMessages.length > 0 || currentSessionId !== null) {
            return;
         }
         await loadSessionMessages(ownerKey, aiChatSessions[0].id);
      }
      setRestoring(true);
      restoreLatestSession()
         .catch((): void => undefined)
         .finally((): void => {
            if (useAiChatStore.getState().ownerKey === ownerKey) {
               setRestoring(false);
            }
         });
   }, [isSignedIn, ownerKey, queryClient]);

   return isRestoring;
}

export function useAiChatSessions(): AiChatSessionsController {
   const queryClient: QueryClient = useQueryClient();
   const ownerKey: string = useAiChatStore((aiChatState) => aiChatState.ownerKey);
   const [errorMessage, setErrorMessage] = useState<string | null>(null);
   const aiChatSessionsQuery: UseQueryResult<AiChatSession[]> = useQuery<AiChatSession[]>({
      queryKey: aiChatSessionsKey(ownerKey),
      queryFn: listAiChatSessions,
   });
   const openMutation: UseMutationResult<boolean, unknown, number> = useMutation<boolean, unknown, number>({
      mutationFn: (sessionId: number) => loadSessionMessages(ownerKey, sessionId),
   });
   const deleteMutation: UseMutationResult<void, unknown, number> = useMutation<void, unknown, number>({
      mutationFn: deleteAiChatSession,
      onSuccess(_result: void, sessionId: number): void {
         if (useAiChatStore.getState().sessionId === sessionId) {
            useAiChatStore.getState().resetChat();
         }
         void queryClient.invalidateQueries({ queryKey: AI_CHAT_SESSIONS_KEY });
      },
      onError(error: unknown): void {
         setErrorMessage(getErrorMessage(error));
      },
   });

   function openSession(sessionId: number, onOpened: () => void): void {
      setErrorMessage(null);
      openMutation.mutate(sessionId, {
         onSuccess(isLoaded: boolean): void {
            if (isLoaded) {
               onOpened();
            }
         },
         onError(error: unknown): void {
            setErrorMessage(getErrorMessage(error));
            void queryClient.invalidateQueries({ queryKey: AI_CHAT_SESSIONS_KEY });
         },
      });
   }

   function deleteSession(sessionId: number): void {
      setErrorMessage(null);
      deleteMutation.mutate(sessionId);
   }

   return {
      aiChatSessions: aiChatSessionsQuery.data ?? [],
      isLoading: aiChatSessionsQuery.isPending,
      errorMessage: errorMessage ?? (aiChatSessionsQuery.isError ? getErrorMessage(aiChatSessionsQuery.error) : null),
      openingSessionId: openMutation.isPending ? (openMutation.variables ?? null) : null,
      deletingSessionId: deleteMutation.isPending ? (deleteMutation.variables ?? null) : null,
      openSession,
      deleteSession,
   };
}

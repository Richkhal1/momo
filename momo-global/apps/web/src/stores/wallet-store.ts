import { create } from 'zustand'
import type { Wallet, VirtualCard } from '../lib/types'

interface WalletState {
  wallet: Wallet | null
  cards: VirtualCard[]
  isWalletLoading: boolean
  isCardsLoading: boolean

  setWallet: (wallet: Wallet) => void
  setCards: (cards: VirtualCard[]) => void
  setWalletLoading: (loading: boolean) => void
  setCardsLoading: (loading: boolean) => void
  updateCard: (card: VirtualCard) => void
}

export const useWalletStore = create<WalletState>((set) => ({
  wallet: null,
  cards: [],
  isWalletLoading: true,
  isCardsLoading: true,

  setWallet: (wallet) => set({ wallet, isWalletLoading: false }),
  setCards: (cards) => set({ cards, isCardsLoading: false }),
  setWalletLoading: (loading) => set({ isWalletLoading: loading }),
  setCardsLoading: (loading) => set({ isCardsLoading: loading }),
  updateCard: (card) =>
    set((state) => ({
      cards: state.cards.map((c) => (c.id === card.id ? card : c)),
    })),
}))

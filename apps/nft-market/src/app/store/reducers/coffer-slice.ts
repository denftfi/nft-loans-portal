import { createSelector, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { isDev, loadState } from "@fantohm/shared-web3";
import { BackendLoadingStatus, COffer } from "../../types/backend-types";
import { RootState } from "..";

export type COffers = {
  [cofferId: string]: COffer;
};

export type COfferLoadStatus = {
  [key: string]: BackendLoadingStatus;
};

export interface COfferState {
  readonly coffersLoadStatus: BackendLoadingStatus;
  readonly coffers: COffers;
  readonly isDev: boolean;
  readonly loadCOfferStatus: COfferLoadStatus;
  readonly createCOfferStatus: BackendLoadingStatus;
}

// initial wallet slice state
const previousState = loadState("coffers");
const initialState: COfferState = {
  coffers: [],
  ...previousState, // overwrite assets and currencies from cache if recent
  isDev: isDev,
  loadCOfferStatus: [],
  coffersLoadStatus: BackendLoadingStatus.idle,
  createCOfferStatus: BackendLoadingStatus.idle,
};

// create slice and initialize reducers
const coffersSlice = createSlice({
  name: "coffers",
  initialState,
  reducers: {
    updateCOffer: (state, action: PayloadAction<COffer>) => {
      state.coffers = {
        ...state.coffers,
        ...{
          [action.payload.id || ""]: {
            ...state.coffers[action.payload.id || ""],
            ...action.payload,
          },
        },
      };
    },
    updateCOffers: (state, action: PayloadAction<COffers>) => {
      const merged: COffers = {};
      Object.entries(action.payload).forEach(([cofferId, coffer]) => {
        merged[cofferId] = {
          ...state.coffers[cofferId || ""],
          ...coffer,
        };
      });
      state.coffers = { ...state.coffers, ...merged };
    },
    deleteCOffer: (state, action: PayloadAction<COffer>) => {
      delete state.coffers[action.payload.id || ""];
    },
  },
});

export const coffersReducer = coffersSlice.reducer;
// actions are automatically generated and exported by the builder/thunk
export const { updateCOffer, updateCOffers, deleteCOffer } = coffersSlice.actions;

const baseInfo = (state: RootState) => state.coffers;
export const getCOfferState = createSelector(baseInfo, (coffers) => coffers);

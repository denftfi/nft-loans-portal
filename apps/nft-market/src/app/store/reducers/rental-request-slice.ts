import {
  createAsyncThunk,
  createSelector,
  createSlice,
  PayloadAction,
} from "@reduxjs/toolkit";
import { isDev, loadState } from "@fantohm/shared-web3";
import { BackendLoadingStatus, RentalRequest } from "../../types/backend-types";
import { BackendApi } from "../../api";
import { RootState } from "..";
import { RentalRequestAsyncThunk } from "./interfaces";

export type RentalRequests = {
  [rentalRequestId: string]: RentalRequest;
};

export type RentalRequestLoadStatus = {
  [key: string]: BackendLoadingStatus;
};

export interface RentalRequestState {
  readonly rentalRequestsLoadStatus: BackendLoadingStatus;
  readonly rentalRequests: RentalRequests;
  readonly isDev: boolean;
  readonly loadRentalRequestStatus: RentalRequestLoadStatus;
  readonly createRentalRequestStatus: BackendLoadingStatus;
}

/*
createRentalRequest: loads all rentalRequests
params:
- networkId: number
- address: string
- provider: JsonRpcProvider
returns: void
*/
export const createRentalRequest = createAsyncThunk(
  "rentalRequests/createRentalRequest",
  async (request: RentalRequestAsyncThunk, { getState, rejectWithValue, dispatch }) => {
    const thisState: any = getState();
    if (thisState.backend.authSignature) {
      const result: any = await BackendApi.createRentalRequest(
        thisState.backend.authSignature,
        request
      );
      if (result?.id) {
        dispatch(updateRentalRequest(result));
      }
      return result;
    } else {
      return rejectWithValue("No authorization found.");
    }
  }
);

export const updateRentalRequestTerms = createAsyncThunk(
  "rentalRequests/updateRentalRequestTerms",
  async (request: RentalRequestAsyncThunk, { getState, rejectWithValue, dispatch }) => {
    const thisState: any = getState();
    if (thisState.backend.authSignature) {
      const result: any = await BackendApi.updateRentalRequestTerms(
        thisState.backend.authSignature,
        request
      );
      if (result?.id) {
        dispatch(updateRentalRequest(result));
      }
      return result;
    } else {
      return rejectWithValue("No authorization found.");
    }
  }
);

export const removeRentalRequest = createAsyncThunk(
  "rentalRequests/removeRentalRequest",
  async (requestId: string, { getState, rejectWithValue, dispatch }) => {
    const thisState: any = getState();
    if (thisState.backend.authSignature) {
      const result: any = await BackendApi.removeRentalRequest(
        thisState.backend.authSignature,
        requestId
      );
      if (result?.id) {
        dispatch(deleteRentalRequest(result));
      }
      return result;
    } else {
      return rejectWithValue("No authorization found.");
    }
  }
);

// initial wallet slice state
const previousState = loadState("rentalRequest");
const initialState: RentalRequestState = {
  rentalRequests: [],
  ...previousState, // overwrite assets and currencies from cache if recent
  isDev: isDev,
  loadRentalRequestStatus: [],
  rentalRequestsLoadStatus: BackendLoadingStatus.idle,
  createRentalRequestStatus: BackendLoadingStatus.idle,
};

// create slice and initialize reducers
const rentalRequestsSlice = createSlice({
  name: "rentalRequests",
  initialState,
  reducers: {
    updateRentalRequest: (state, action: PayloadAction<RentalRequest>) => {
      state.rentalRequests = {
        ...state.rentalRequests,
        ...{
          [action.payload.id || ""]: {
            ...state.rentalRequests[action.payload.id || ""],
            ...action.payload,
          },
        },
      };
    },
    updateRentalRequests: (state, action: PayloadAction<RentalRequests>) => {
      const merged: RentalRequests = {};
      Object.entries(action.payload).forEach(([requestId, request]) => {
        merged[requestId] = {
          ...state.rentalRequests[requestId || ""],
          ...request,
        };
      });
      state.rentalRequests = { ...state.rentalRequests, ...merged };
    },
    deleteRentalRequest: (state, action: PayloadAction<RentalRequest>) => {
      delete state.rentalRequests[action.payload.id || ""];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(createRentalRequest.pending, (state, action) => {
      state.createRentalRequestStatus = BackendLoadingStatus.loading;
    });
    builder.addCase(
      createRentalRequest.fulfilled,
      (state, action: PayloadAction<RentalRequest | boolean>) => {
        state.createRentalRequestStatus = BackendLoadingStatus.succeeded;
        if (
          action.payload !== false &&
          typeof action.payload !== "boolean" &&
          action.payload.id
        ) {
          state.rentalRequests = {
            ...state.rentalRequests,
            ...{ [action.payload.id]: action.payload },
          };
        }
      }
    );
    builder.addCase(createRentalRequest.rejected, (state, action) => {
      state.createRentalRequestStatus = BackendLoadingStatus.failed;
    });
  },
});

export const rentalRequestsReducer = rentalRequestsSlice.reducer;
// actions are automatically generated and exported by the builder/thunk
export const { updateRentalRequest, updateRentalRequests, deleteRentalRequest } =
  rentalRequestsSlice.actions;

const baseInfo = (state: RootState) => state.rentalRequests;
export const getRentalRequestState = createSelector(
  baseInfo,
  (rentalRequests) => rentalRequests
);

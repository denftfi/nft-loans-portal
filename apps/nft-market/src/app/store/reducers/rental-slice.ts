import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import {
  erc165Abi,
  ercType,
  getLiqdRentalVaultAddress,
  isDev,
  liqdRentalVault,
  loadState,
  TokenType,
} from "@fantohm/shared-web3";
import {
  BackendLoadingStatus,
  Rental,
  RentalRequestType,
} from "../../types/backend-types";
import { RentalAsyncThunk, RentalDetailsAsyncThunk } from "./interfaces";
import { RootState } from "..";
import { BigNumber, ContractReceipt, ContractTransaction, ethers, Event } from "ethers";
import { addAlert } from "./app-slice";

export type CreateRentalEvent = {
  event: string;
  args: {
    lender: string;
    borrower: string;
    collection: string;
    tokenId: string;
    expireAt: number;
    nftTokenType: TokenType;
  };
};

export type CloseRentalEvent = {
  event: string;
  args: {
    rentalId: string;
  };
};

export type Rentals = {
  [rentalId: string]: Rental;
};

export type RentalLoadStatus = {
  [key: string]: BackendLoadingStatus;
};

export interface RentalsState {
  readonly rentals: Rentals;
  readonly isDev: boolean;
  readonly rentalCreationStatus: BackendLoadingStatus;
  readonly rentalReadStatus: BackendLoadingStatus;
  readonly closeRentalStatus: BackendLoadingStatus;
}

export type RentalDetailsResponse = {
  lender: string;
  borrower: string;
  wallet: string;
  collection: string;
  tokenId: string;
  expireAt: BigNumber;
  nftTokenType: number;
  status: number;
};

export type RentalDetails = {
  lender: string;
  borrower: string;
  wallet: string;
  collection: string;
  tokenId: string;
  expireAt: BigNumber;
  nftTokenType: number;
  status: number;
  contractRentalId?: string;
};

export enum RentalDetailsStatus {
  INRENT,
  EXPIRED,
}

/*
createRental: add rental to contract
params:
- networkId: number
- address: string
- provider: JsonRpcProvider
returns: void
*/
export const contractCreateRental = createAsyncThunk(
  "rental/contractCreateRental",
  async ({ rental, provider, networkId }: RentalAsyncThunk, { getState, dispatch }) => {
    const signer = provider.getSigner();

    const nftContract = new ethers.Contract(rental.collection, erc165Abi);

    const contractType = await ercType(nftContract);

    const lendingContract = new ethers.Contract(
      getLiqdRentalVaultAddress(networkId).currentVersion,
      liqdRentalVault,
      signer
    );

    // put the params in an object to make it very clear in contract call
    const params = {
      borrower: rental.borrower.address,
      lender: rental.lender.address,
      collection: rental.collection,
      currencyAddress: rental.request.payCurrency,
      tokenId: rental.request.tokenId,
      nftTokenType: contractType || 0, // token type
      payCurrency: rental.request.payCurrency,
      payAmount: rental.request.payAmount.toString(),
      rentalDuration: rental.request.rentalDuration,
      expireAt: Math.floor(new Date(rental.request.expireAt).getTime() / 1000),
      createdAt: Math.floor(new Date(rental.request.rentalCreatedAt).getTime() / 1000),
      lenderSignature: rental.request.lenderSignature || "0x",
      borrowerSignature: rental.request.borrowerSignature || "0x",
    };

    try {
      // call the contract
      const approveTx: ContractTransaction =
        rental.request.type === RentalRequestType.TokenRequestByBorrower
          ? await lendingContract["acceptBorrowerRentalRequest"](
              {
                lender: params.lender,
                borrower: params.borrower,
                collection: params.collection,
                tokenId: params.tokenId,
                nftTokenType: params.nftTokenType,
                payCurrency: params.payCurrency,
                payAmount: params.payAmount,
                rentalDuration: params.rentalDuration,
                expireAt: params.expireAt,
                createdAt: params.createdAt,
              },
              params.lenderSignature,
              params.borrowerSignature
            )
          : await lendingContract["acceptBorrowerCollectionRentalRequest"](
              params.lender,
              params.tokenId,
              {
                borrower: params.borrower,
                collection: params.collection,
                nftTokenType: params.nftTokenType,
                payCurrency: params.payCurrency,
                payAmount: params.payAmount,
                rentalDuration: params.rentalDuration,
                expireAt: params.expireAt,
                createdAt: params.createdAt,
              },
              params.lenderSignature,
              params.borrowerSignature
            );
      const response: ContractReceipt = await approveTx.wait();
      const event: Event | undefined = response.events?.find(
        (event: CreateRentalEvent | Event) =>
          !!event.event && event.event === "RentalCreated"
      );
      if (event && event.args) {
        const totalRentals = await lendingContract["totalRentalIdsByLender"](
          params.lender
        );
        return await lendingContract["rentalIdsByLender"](
          params.lender,
          totalRentals - 1
        );
      } else {
        return false;
      }
    } catch (e: any) {
      if (e.error === undefined) {
        let message;
        if (e.message === "Internal JSON-RPC error.") {
          message = e.data.message;
        } else {
          message = e.message;
        }
        if (typeof message === "string") {
          dispatch(addAlert({ message: `Unknown error: ${message}`, severity: "error" }));
        }
      } else {
        dispatch(
          addAlert({ message: `Unknown error: ${e.error.message}`, severity: "error" })
        );
      }
      return false;
    }
  }
);

/*
closeRental: add rental to contract
params:
- rentalId: number;
- provider: JsonRpcProvider;
- networkId: number;
returns: number | boolean
*/
export const contractCloseRental = createAsyncThunk(
  "rental/closeRental",
  async ({ rental, provider, networkId }: RentalDetailsAsyncThunk) => {
    const signer = provider.getSigner();
    const lendingContract = new ethers.Contract(
      getLiqdRentalVaultAddress(networkId).currentVersion,
      liqdRentalVault,
      signer
    );
    const liquidateTxn: ContractTransaction = await lendingContract["closeRental"](
      rental.contractRentalId
    );
    try {
      const response: ContractReceipt = await liquidateTxn.wait();
      const event: Event | undefined = response.events?.find(
        (event: CloseRentalEvent | Event) =>
          !!event.event && event.event === "RentalClosed"
      );
      if (event && event.args) {
        return rental.id;
      } else {
        return null;
      }
    } catch (e) {
      return null;
    }
  }
);

/*
getRentalDetailsFromContract: add rental to contract
params:
- rentalId: number
- address: string
- provider: JsonRpcProvider
returns: void
*/
export const getRentalDetailsFromContract = createAsyncThunk(
  "rental/getRentalDetailsFromContract",
  async ({ rental, networkId, provider }: RentalDetailsAsyncThunk) => {
    const lendingContract = new ethers.Contract(
      getLiqdRentalVaultAddress(networkId).currentVersion,
      liqdRentalVault,
      provider
    );
    // call the contract
    const rentalDetails: RentalDetailsResponse = await lendingContract["rentals"](
      rental.contractRentalId
    );

    return {
      lender: rentalDetails.lender,
      borrower: rentalDetails.borrower,
      wallet: rentalDetails.wallet,
      collection: rentalDetails.collection,
      tokenId: rentalDetails.tokenId,
      expireAt: rentalDetails.expireAt,
      nftTokenType: rentalDetails.nftTokenType,
      status: rentalDetails.status,
      contractRentalId: rental.contractRentalId,
    } as RentalDetails;
  }
);

// initial wallet slice state
const previousState = loadState("rentals");
const initialState: RentalsState = {
  rentals: [],
  ...previousState, // overwrite assets and currencies from cache if recent
  isDev: isDev,
  rentalCreationStatus: BackendLoadingStatus.idle,
  rentalReadStatus: BackendLoadingStatus.idle,
  closeRentalStatus: BackendLoadingStatus.idle,
};

// create slice and initialize reducers
const rentalsSlice = createSlice({
  name: "listings",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(contractCreateRental.pending, (state, action) => {
      state.rentalCreationStatus = BackendLoadingStatus.loading;
    });
    builder.addCase(contractCreateRental.fulfilled, (state, action) => {
      state.rentalCreationStatus = BackendLoadingStatus.succeeded;
      // dispatch update rental status
    });
    builder.addCase(contractCreateRental.rejected, (state, action) => {
      state.rentalCreationStatus = BackendLoadingStatus.failed;
    });
    builder.addCase(getRentalDetailsFromContract.pending, (state, action) => {
      state.rentalReadStatus = BackendLoadingStatus.loading;
    });
    builder.addCase(getRentalDetailsFromContract.fulfilled, (state, action) => {
      state.rentalReadStatus = BackendLoadingStatus.succeeded;
      // dispatch update rental status
    });
    builder.addCase(getRentalDetailsFromContract.rejected, (state, action) => {
      state.rentalReadStatus = BackendLoadingStatus.failed;
    });
    builder.addCase(contractCloseRental.pending, (state, action) => {
      state.closeRentalStatus = BackendLoadingStatus.loading;
    });
    builder.addCase(contractCloseRental.fulfilled, (state, action) => {
      state.closeRentalStatus = BackendLoadingStatus.succeeded;
      // dispatch update rental status
    });
    builder.addCase(contractCloseRental.rejected, (state, action) => {
      state.closeRentalStatus = BackendLoadingStatus.failed;
    });
  },
});

export const rentalsReducer = rentalsSlice.reducer;
// actions are automatically generated and exported by the builder/thunk
//export const { } = listingsSlice.actions;

const baseInfo = (state: RootState) => state.rentals;
export const getRentalsState = createSelector(baseInfo, (rentals) => rentals);

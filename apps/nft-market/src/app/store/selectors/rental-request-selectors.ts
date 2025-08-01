import { createSelector } from "@reduxjs/toolkit";
import { RootState } from "..";
import { sortRentalRequestByDate } from "../../helpers/sort-functions";
import { Asset, RentalRequest, RentalRequestType } from "../../types/backend-types";

const selectRentalRequests = (state: RootState) => state.rentalRequests.rentalRequests;

const selectRentalRequestAsset = (state: RootState, asset: Asset | null) => asset;
export const selectRentalRequestFromAsset = createSelector(
  selectRentalRequests,
  selectRentalRequestAsset,
  (requests, asset) => {
    if (asset === null) return {} as RentalRequest;
    const matches = Object.entries(requests).filter(([key, request]) => {
      const rtn =
        request.collection?.toLowerCase() === asset.assetContractAddress?.toLowerCase() &&
        request.tokenId === asset.tokenId &&
        request.type === RentalRequestType.TokenRequestByLender;
      return rtn;
    });
    const rentalRequestMatches = matches.map(([key, request]) => request); // get just the rental request
    rentalRequestMatches.sort(sortRentalRequestByDate); // sort by date to get the most recent in case there's more than one

    if (rentalRequestMatches) {
      return rentalRequestMatches[0];
    } else {
      return {} as RentalRequest;
    }
  }
);

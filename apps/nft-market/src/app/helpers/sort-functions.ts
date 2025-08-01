import { Listing, RentalRequest } from "../types/backend-types";

export const sortListingByDate = (listingA: Listing, listingB: Listing) =>
  Date.parse(listingB.updatedAt || "") - Date.parse(listingA.updatedAt || "");

export const sortRentalRequestByDate = (
  requestA: RentalRequest,
  requestB: RentalRequest
) => Date.parse(requestB.createdAt || "") - Date.parse(requestA.createdAt || "");

// external libs
import axios, { AxiosResponse } from "axios";
import {
  createApi,
  FetchArgs,
  fetchBaseQuery,
  retry,
} from "@reduxjs/toolkit/query/react";
import * as queryString from "query-string";
import { JsonRpcProvider } from "@ethersproject/providers";

// internal libs
import {
  AllAssetsResponse,
  AllListingsResponse,
  Asset,
  CreateListingRequest,
  Listing,
  LoginResponse,
  Terms,
  Notification,
  CreateListingResponse,
  Loan,
  Offer,
  BackendAssetQueryParams,
  BackendLoanQueryParams,
  BackendOfferQueryParams,
  BackendStandardQuery,
  PlatformWalletInfo,
  BackendNotificationQueryParams,
  Collection,
  BackendCollectionQuery,
  User,
  NftPrice,
  BackendNftAssetsQueryParams,
  BackendNftAssetsQueryResponse,
  SendReport,
  AffiliateData,
  SaveAffiliateResponse,
  RentalRequest,
  CreateRentalRequest,
  BackendRentalQueryParams,
  AllRentalRequestsResponse,
  Rental,
  BackendRentalRequestQueryParams,
  COffer,
  CreateCOffer,
  BackendCOfferQueryParams,
  AllCOffersResponse,
  UpdateLoanStatusRequest,
  UpdateLoanStatusResponse,
  PaginatedResponse,
  AffiliateFeeResponse,
  AllUsersResponse,
  GetNftCollectionsQueryParams,
  GetNftCollectionsResponse,
  CreateRequestOffersListingRequest,
  BackendMyLoanQueryParams,
  BackendMyNotificationQueryParams,
} from "../types/backend-types";
import { ListingQueryParam } from "../store/reducers/interfaces";
import { RootState } from "../store";
import {
  assetAryToAssets,
  dropHelperDates,
  listingAryToListings,
  listingToCreateListingRequest,
  rentalRequestAryToRentalRequests,
  cofferAryToCOffers,
} from "../helpers/data-translations";
import {
  updateAsset,
  updateAssets,
  updateAssetsFromBackend,
  updateAssetsFromListings,
} from "../store/reducers/asset-slice";
import { updateListing, updateListings } from "../store/reducers/listing-slice";
import { isDev } from "@fantohm/shared-web3";
import {
  updateRentalRequest,
  updateRentalRequests,
} from "../store/reducers/rental-request-slice";
import { updateCOffer, updateCOffers } from "../store/reducers/coffer-slice";

export const WEB3_SIGN_MESSAGE =
  "Welcome to Liqdnft!\n\nTo get started, click Sign In and accept our Terms of Service: <https://liqdnft.com/term> \n\nThis request will not trigger a blockchain transaction or cost any gas fees.";

export const NFT_MARKETPLACE_API_URL = isDev
  ? "https://apitest.liqdnft.com/api" // "http://localhost:3000/api" /* dev */, "https://apitest.liqdnft.com/api" /* v2 testnet */, "https://apitestv1.liqdnft.com/api" /* v1 testnet */
  : "https://api.liqdnft.com/api"; // "http://localhost:3000/api" /* dev */, "https://api.liqdnft.com/api" /* mainnet */

// todo: move to rtkquery
export const doLogin = (
  address: string,
  referralCode: string
): Promise<LoginResponse> => {
  const url = `${NFT_MARKETPLACE_API_URL}/auth/login`;
  return axios
    .post(url, { address, referralCode })
    .then((resp: AxiosResponse<LoginResponse>) => {
      return resp.data;
    });
};

// todo: RTK query version exists, delete this version
export const createListing = async (
  signature: string,
  asset: Asset,
  term: Terms
): Promise<Listing | string> => {
  const url = `${NFT_MARKETPLACE_API_URL}/asset-listing`;
  const listingParams = listingToCreateListingRequest(asset, term);
  return axios
    .post(url, listingParams, {
      headers: { Authorization: `Bearer ${signature}` },
    })
    .then(async (resp: AxiosResponse<CreateListingResponse>) => {
      return createListingResponseToListing(resp.data);
    })
    .catch((error) => {
      return error;
    });
};

export const createRentalRequest = async (
  signature: string,
  request: CreateRentalRequest
): Promise<RentalRequest> => {
  const url = `${NFT_MARKETPLACE_API_URL}/rental-request`;
  return axios
    .post(url, request, {
      headers: { Authorization: `Bearer ${signature}` },
    })
    .catch((error) => {
      return error;
    });
};

export const getRentalRequest = async (id: string): Promise<RentalRequest> => {
  const url = `${NFT_MARKETPLACE_API_URL}/rental-request/${id}`;
  return axios
    .get(url)
    .catch((error) => {
      return error;
    })
    .then((result) => result.data);
};

export const updateRentalRequestTerms = async (
  signature: string,
  request: CreateRentalRequest
): Promise<RentalRequest> => {
  const url = `${NFT_MARKETPLACE_API_URL}/rental-request/${request.id}`;
  return axios
    .put(url, request, {
      headers: { Authorization: `Bearer ${signature}` },
    })
    .catch((error) => {
      return error;
    });
};

export const removeRentalRequest = async (
  signature: string,
  requestId: string
): Promise<RentalRequest> => {
  const url = `${NFT_MARKETPLACE_API_URL}/rental-request/${requestId}`;
  return axios
    .delete(url, {
      headers: { Authorization: `Bearer ${signature}` },
    })
    .catch((error) => {
      return error;
    });
};

export const getAssetListingStatus = async (assetListingId: string): Promise<string> => {
  const url = `${NFT_MARKETPLACE_API_URL}/asset-listing/${assetListingId}`;
  return axios
    .get(url)
    .then((resp: AxiosResponse<Listing>) => {
      return resp.data?.status;
    })
    .catch((error) => {
      return error.response.data.message;
    });
};

export const getOfferStatusFromTermId = async (termId: string): Promise<string> => {
  const url = `${NFT_MARKETPLACE_API_URL}/offer/term/${termId}`;
  return axios
    .get(url)
    .then((resp: AxiosResponse<Offer>) => {
      return resp.data?.status;
    })
    .catch((error) => {
      return error.response.data.message;
    });
};

// todo: move to rtkquery
export const getAffiliateAddresses = async (
  signature: string,
  address: string
): Promise<AffiliateData> => {
  const url = `${NFT_MARKETPLACE_API_URL}/affiliate/all?affiliate=${address}`;
  return axios
    .get(url, {
      headers: { Authorization: `Bearer ${signature}` },
    })
    .then((resp: AxiosResponse<PaginatedResponse<AffiliateData>>) => {
      return {
        referredAddresses: resp.data.data,
      };
    })
    .catch((error) => {
      return error.response.data.message;
    });
};

// todo: move to rtkquery
export const getAffiliateFees = async (
  signature: string,
  address: string
): Promise<AffiliateData> => {
  const url = `${NFT_MARKETPLACE_API_URL}/affiliate/fee/${address}?proof=true`;
  return axios
    .get(url, {
      headers: { Authorization: `Bearer ${signature}` },
    })
    .then((resp: AxiosResponse<AffiliateFeeResponse>) => {
      return {
        affiliateFees: resp.data.affiliateFees,
        proofs: resp.data.proofs,
      };
      // return resp.data;
    })
    .catch((error) => {
      return error.response.data.message;
    });
};

// todo: move to rtkquery
export const saveAffiliate = async (
  signature: string,
  address: string,
  referralCode: string
): Promise<AffiliateData> => {
  const url = `${NFT_MARKETPLACE_API_URL}/affiliate`;
  return axios
    .post(
      url,
      { user: address, affiliate: referralCode },
      { headers: { Authorization: `Bearer ${signature}` } }
    )
    .then((resp: AxiosResponse<SaveAffiliateResponse>): AffiliateData => {
      return {
        referralCode: resp.data.data.affiliate,
      };
    })
    .catch((error) => {
      return error.response.data.message;
    });
};

// todo: we have a signatures helper, move this into that helper, or use that function.
export const handleSignMessage = async (
  address: string,
  provider: JsonRpcProvider
): Promise<string> => {
  const signer = provider.getSigner(address);
  try {
    return (await signer.signMessage(WEB3_SIGN_MESSAGE)) as string;
  } catch (e) {
    return "";
  }
};

// todo: move to data translators file
const createListingResponseToListing = (
  createListingResponse: CreateListingResponse
): Listing => {
  const { term, ...listing } = createListingResponse;
  return { ...listing, term: term };
};

// sort function to order Notifications by date desc
const notificationDateOldestFirst = (a: Notification, b: Notification): number => {
  if (!a.createdAt || !b.createdAt) return 0;
  return Date.parse(b.createdAt) - Date.parse(a.createdAt);
};

export const queryAssetsFromBackend = async (
  assets: {
    contractAddress: string;
    tokenId: string;
  }[]
): Promise<Asset[]> => {
  const assetsQuery = assets
    .filter(
      (asset, index) =>
        assets.findIndex(
          (item) =>
            item.contractAddress === asset.contractAddress &&
            item.tokenId === (asset.tokenId.length === 0 ? item.tokenId : asset.tokenId)
        ) === index
    )
    .map((asset) =>
      axios
        .get(
          `${NFT_MARKETPLACE_API_URL}/nft/detail/${asset.contractAddress}/${asset.tokenId}`
        )
        .then(async (resp) => {
          return resp.data;
        })
        .catch((error) => {
          return error;
        })
    );
  try {
    return await Promise.all(assetsQuery);
  } catch (e) {
    console.log("query assets from backend: ", e);
    return [];
  }
};

// todo: move to backend data types file
const standardQueryParams: BackendStandardQuery = {
  skip: 0,
  take: 50,
};

/* staggeredBaseQuery is repsponsible for:
- setting the base url
- setting the auth headers
- automating retries
- handling standard errors
*/
const staggeredBaseQuery = retry(
  async (args: string | FetchArgs, api, extraOptions) => {
    const result = await fetchBaseQuery({
      baseUrl: NFT_MARKETPLACE_API_URL,
      prepareHeaders: (headers, { getState }) => {
        const signature = (getState() as RootState).backend.authSignature;
        headers.set("authorization", `Bearer ${signature}`);
        return headers;
      },
      paramsSerializer: (params) =>
        queryString.stringify(params, { arrayFormat: "bracket" }),
    })(args, api, extraOptions);
    if (result.error) {
      // fail immediately if it's a 500 error
      if (result.error?.status === 500) {
        retry.fail(result.error);
      }
    }
    return result;
  },
  {
    maxRetries: 5,
  }
);

// RTK Query backendApi
// All api interactions with the liqd backend api should be defined here
export const backendApi = createApi({
  reducerPath: "backendApi",
  tagTypes: [
    "Asset",
    "Collection",
    "Listing",
    "Loan",
    "RentalRequest",
    "Rental",
    "COffer",
    "Notification",
    "Offer",
    "Order",
    "PlatformWalletInfo",
    "Terms",
    "User",
    "Mail",
  ],
  baseQuery: staggeredBaseQuery,
  endpoints: (builder) => ({
    // Assets
    /**
     * getAssets - fetch asset records from our internal DB
     * @deprecated use getNftAssets instead
     * Currently used to fetch asset status. New api should be developed specific to this use case.
     */
    getAssets: builder.query<Asset[], Partial<BackendAssetQueryParams>>({
      query: (queryParams) => ({
        url: `asset/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: AllAssetsResponse, meta, arg) => response.data,
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Asset[] } = await queryFulfilled;
        dispatch(updateAssets(assetAryToAssets(data)));
      },
      providesTags: (result, error, queryParams) =>
        result
          ? [...result.map(({ id }) => ({ type: "Asset" as const, id })), "Asset"]
          : ["Asset"],
    }),
    getAsset: builder.query<Asset, string | undefined>({
      query: (id) => ({
        url: `asset/${id}`,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Asset } = await queryFulfilled;
        dispatch(updateAsset(data));
      },
      providesTags: ["Asset"],
    }),
    deleteAsset: builder.mutation<Asset, Partial<Asset> & Pick<Asset, "id">>({
      query: ({ id, ...asset }) => {
        return {
          url: `asset/${id}`,
          method: "DELETE",
        };
      },
      invalidatesTags: (result, error, arg) => [{ type: "Asset", id: arg.id }],
    }),
    validateNFT: builder.query<boolean, string | undefined>({
      query: (id) => ({
        url: `nft/validate-nft/${id}`,
      }),
      providesTags: ["Asset"],
    }),
    // Collections
    getCollections: builder.query<Collection[], Partial<BackendCollectionQuery>>({
      query: (queryParams) => ({
        url: `collection/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: { count: number; data: Collection[] }, meta, arg) =>
        response.data,
      providesTags: (result, error, queryParams) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Collection" as const, id })),
              "Collection",
            ]
          : ["Collection"],
    }),
    getCollectionsCount: builder.query<number, Partial<BackendCollectionQuery>>({
      query: (queryParams) => ({
        url: `collection/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: { count: number; data: Collection[] }, meta, arg) =>
        response.count,
    }),
    // Listings
    getListings: builder.query<Listing[], Partial<ListingQueryParam>>({
      query: (queryParams) => ({
        url: `asset-listing/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: AllListingsResponse, meta, arg) =>
        response.data.map((listing: Listing) => {
          const { term, ...formattedListing } = listing;
          return { ...formattedListing, term: term } as Listing;
        }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Listing[] } = await queryFulfilled;
        const assets = data.map((listing: Listing) => listing.asset);
        dispatch(updateListings(listingAryToListings(data)));
        dispatch(updateAssetsFromListings(assetAryToAssets(assets))); // could this potentially update with old listing data?
      },
      providesTags: (result, error, queryParams) =>
        result
          ? [...result.map(({ id }) => ({ type: "Listing" as const, id })), "Listing"]
          : ["Listing"],
    }),
    getListing: builder.query<Listing, string | undefined>({
      query: (id) => ({
        url: `asset-listing/${id}`,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Listing } = await queryFulfilled;
        if (data && data.id) {
          dispatch(updateListing(data));
        }
      },
      providesTags: (result, error, queryParams) => [
        { type: "Listing" as const, id: result?.id || "" },
      ],
    }),
    createListing: builder.mutation<CreateListingRequest, Partial<CreateListingRequest>>({
      query: (body) => {
        return {
          url: `asset-listing`,
          method: "POST",
          body,
        };
      },
      invalidatesTags: ["Listing", "Asset", "Terms"],
    }),
    createRequestOffersListing: builder.mutation<
      Listing,
      CreateRequestOffersListingRequest
    >({
      query: (body) => {
        return {
          url: `asset-listing/request-offers`,
          method: "POST",
          body,
        };
      },
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Listing } = await queryFulfilled;
        if (data && data.id) {
          dispatch(updateListing(data));
          dispatch(updateAsset({ ...data.asset }));
        }
      },
      invalidatesTags: ["Listing", "Asset", "Terms"],
    }),
    deleteListing: builder.mutation<Listing, string | undefined>({
      query: (id) => {
        return {
          url: `asset-listing/${id}`,
          method: "DELETE",
        };
      },
      invalidatesTags: ["Listing", "Asset", "Terms", "Offer", "COffer"],
    }),
    updateListing: builder.mutation<Listing, Partial<Listing> & Pick<Listing, "id">>({
      query: ({ id, ...patch }) => ({
        url: `asset-listing/${id}`,
        method: "PUT",
        body: { ...patch, id },
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Listing } = await queryFulfilled;
        if (data && data.id) {
          dispatch(updateListing(data));
        }
      },
      transformResponse: (response: Listing, meta, arg) => response,
      invalidatesTags: ["Terms", "Listing", "Offer", "COffer"],
    }),
    resetPendingListing: builder.mutation<Listing, string | undefined>({
      query: (id) => ({
        url: `asset-listing/reset-pending/${id}`,
        method: "PUT",
        body: { id },
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Listing } = await queryFulfilled;
        if (data && data.id) {
          dispatch(updateListing(data));
        }
      },
      transformResponse: (response: Listing, meta, arg) => response,
      invalidatesTags: ["Terms", "Listing", "Offer", "COffer"],
    }),
    // Terms
    getTerms: builder.query<Terms[], Partial<BackendStandardQuery>>({
      query: (queryParams) => ({
        url: `term/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: { count: number; data: Terms[] }, meta, arg) =>
        response.data,
      providesTags: (result, error, queryParams) =>
        result
          ? [...result.map(({ id }) => ({ type: "Terms" as const, id })), "Terms"]
          : ["Terms"],
    }),
    getTerm: builder.query<Terms, string | undefined>({
      query: (id) => ({
        url: `term/${id}`,
      }),
      providesTags: (result, error, queryParams) => [
        { type: "Terms" as const, id: result?.id || "" },
      ],
    }),
    updateTerms: builder.mutation<Terms, Partial<Terms> & Pick<Terms, "id">>({
      query: ({ id, ...patch }) => ({
        url: `term/${id}`,
        method: "PUT",
        body: { ...patch, id },
      }),
      transformResponse: (response: Terms, meta, arg) => response,
      invalidatesTags: ["Terms", "Listing", "Offer", "COffer"],
    }),
    deleteTerms: builder.mutation<Terms, Partial<Terms> & Pick<Terms, "id">>({
      query: ({ id, ...terms }) => {
        return {
          url: `term/${id}`,
          method: "DELETE",
        };
      },
      invalidatesTags: ["Listing", "Terms", "Offer", "COffer"],
    }),
    // Loans
    getLoans: builder.query<Loan[], Partial<BackendLoanQueryParams>>({
      query: (queryParams) => ({
        url: `loan/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: { count: number; data: Loan[] }, meta, arg) =>
        response.data,
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Loan[] } = await queryFulfilled;
        const assetListings: Listing[] = [];
        const assets: Asset[] = [];
        data.forEach((item) => {
          if (item?.assetListing?.asset) {
            assetListings.push(item.assetListing);
            assets.push(item.assetListing.asset);
          }
        });
        dispatch(updateListings(listingAryToListings(assetListings)));
        dispatch(updateAssetsFromListings(assetAryToAssets(assets))); // could this potentially update with old listing data?
      },
      providesTags: (result, error, queryParams) =>
        result
          ? [...result.map(({ id }) => ({ type: "Loan" as const, id })), "Loan"]
          : ["Loan"],
    }),
    getMyLoans: builder.query<
      { data: Loan[]; count: number },
      Partial<BackendMyLoanQueryParams>
    >({
      query: (queryParams) => ({
        url: `loan/mine`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: { count: number; data: Loan[] }, meta, arg) =>
        response,
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const {
          data: { data },
        }: { data: { data: Loan[]; count: number } } = await queryFulfilled;
        const assetListings: Listing[] = [];
        const assets: Asset[] = [];
        data.forEach((item) => {
          if (item?.assetListing?.asset) {
            assetListings.push(item.assetListing);
            assets.push(item.assetListing.asset);
          }
        });
        dispatch(updateListings(listingAryToListings(assetListings)));
        dispatch(updateAssetsFromListings(assetAryToAssets(assets))); // could this potentially update with old listing data?
      },
      providesTags: (result, error, queryParams) =>
        result
          ? [...result.data.map(({ id }) => ({ type: "Loan" as const, id })), "Loan"]
          : ["Loan"],
    }),
    getLoan: builder.query<Loan, string | undefined>({
      query: (id) => ({
        url: `loan/${id}`,
      }),
      providesTags: (result, error, queryParams) => [
        { type: "Loan" as const, id: result?.id || "" },
      ],
    }),
    createLoan: builder.mutation<boolean, Loan>({
      query: ({ id, borrower, lender, assetListing, term, coffer, ...loan }) => {
        const { collection, ...asset } = dropHelperDates({ ...assetListing.asset }); // backend doesn't like collection
        const loanRequest = {
          ...loan,
          assetListing: {
            ...dropHelperDates({ ...assetListing }),
            asset: dropHelperDates({ ...asset }),
            term: dropHelperDates({ ...assetListing.term }),
          },
          borrower: dropHelperDates({ ...borrower }),
          lender: dropHelperDates({ ...lender }),
          term: dropHelperDates({ ...term }),
          coffer: coffer ? dropHelperDates({ ...coffer }) : undefined,
        };
        return {
          url: `loan`,
          method: "POST",
          body: loanRequest,
        };
      },
      invalidatesTags: ["Terms"],
    }),
    deleteLoan: builder.mutation<Loan, Partial<Loan> & Pick<Loan, "id">>({
      query: ({ id, ...loan }) => {
        return {
          url: `loan/${id}`,
          method: "DELETE",
        };
      },
      invalidatesTags: ["Loan", "Asset", "Listing", "Terms"],
    }),
    resetPartialLoan: builder.mutation<Listing, string | undefined>({
      query: (id) => ({
        url: `loan/reset-status/${id}`,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Listing } = await queryFulfilled;
        if (data && data.id) {
          dispatch(updateListing(data));
          dispatch(updateAsset({ ...data.asset }));
        }
      },
      invalidatesTags: (result, error, queryParams) => [
        { type: "Loan" as const, id: result?.id || "" },
      ],
    }),
    updateLoanStatus: builder.mutation<UpdateLoanStatusResponse, UpdateLoanStatusRequest>(
      {
        query: ({ loanId, lendingContractAddress }) => ({
          url: `loan/update-status`,
          method: "POST",
          body: { loanId, lendingContractAddress },
        }),
        invalidatesTags: (result, error, queryParams) => ["Loan", "Asset", "Listing"],
      }
    ),
    // Offers
    getOffers: builder.query<Offer[], Partial<BackendOfferQueryParams>>({
      query: (queryParams) => ({
        url: `offer/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: { count: number; data: Offer[] }, meta, arg) =>
        response.data,
      providesTags: (result, error, queryParams) =>
        result
          ? [...result.map(({ id }) => ({ type: "Offer" as const, id })), "Offer"]
          : ["Offer"],
    }),
    getMyOffers: builder.query<
      { data: Offer[]; count: number },
      Partial<BackendMyLoanQueryParams>
    >({
      query: (queryParams) => ({
        url: `offer/mine`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: { count: number; data: Offer[] }, meta, arg) =>
        response,
      providesTags: (result, error, queryParams) =>
        result
          ? [...result.data.map(({ id }) => ({ type: "Offer" as const, id })), "Offer"]
          : ["Offer"],
    }),
    getOffer: builder.query<Offer, string | undefined>({
      query: (id) => ({
        url: `offer/${id}`,
      }),
      providesTags: (result, error, queryParams) => [
        { type: "Offer" as const, id: result?.id || "" },
      ],
    }),
    createOffer: builder.mutation<Offer, Partial<Offer>>({
      query: (body) => {
        return {
          url: `offer`,
          method: "POST",
          body,
        };
      },
      invalidatesTags: ["Offer"],
    }),
    updateOffer: builder.mutation<Offer, Partial<Offer> & Pick<Offer, "id">>({
      query: ({ id, ...patch }) => ({
        url: `offer/${id}`,
        method: "PUT",
        body: { ...patch, id },
      }),
      transformResponse: (response: Offer, meta, arg) => response,
      invalidatesTags: ["Terms", "Listing", "Offer"],
    }),
    resetPendingOffer: builder.mutation<Offer, string | undefined>({
      query: (id) => ({
        url: `offer/reset-pending/${id}`,
        method: "PUT",
        body: { id },
      }),
      transformResponse: (response: Offer, meta, arg) => response,
      invalidatesTags: ["Terms", "Listing", "Offer"],
    }),
    deleteOffer: builder.mutation<Offer, Partial<Offer> & Pick<Offer, "id">>({
      query: ({ id, ...offer }) => {
        return {
          url: `offer/${id}`,
          method: "DELETE",
        };
      },
      invalidatesTags: ["Asset", "Listing", "Terms", "Offer"],
    }),
    // Rental Requests
    getRentalRequest: builder.query<RentalRequest, string | undefined>({
      query: (id) => ({
        url: `rental-request/${id}`,
      }),
      transformResponse: async (response: RentalRequest, meta, arg) => {
        return response;
      },
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: RentalRequest } = await queryFulfilled;
        if (data) {
          dispatch(updateRentalRequests(rentalRequestAryToRentalRequests([data])));
          if (data.asset) {
            dispatch(updateAssetsFromListings(assetAryToAssets([data.asset])));
          }
        }
      },
      providesTags: (result, error, queryParams) => [
        { type: "RentalRequest" as const, id: result?.id || "" },
      ],
    }),
    getRentalRequests: builder.query<
      RentalRequest[],
      Partial<BackendRentalRequestQueryParams>
    >({
      query: (queryParams) => ({
        url: `rental-request/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: async (response: AllRentalRequestsResponse, meta, arg) => {
        return response.data;
      },
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: RentalRequest[] } = await queryFulfilled;
        dispatch(updateRentalRequests(rentalRequestAryToRentalRequests(data)));
      },
      providesTags: (result, error, queryParams) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "RentalRequest" as const, id })),
              "RentalRequest",
            ]
          : ["RentalRequest"],
    }),
    createRentalRequest: builder.mutation<RentalRequest, Partial<CreateRentalRequest>>({
      query: (body) => {
        return {
          url: `rental-request`,
          method: "POST",
          body,
        };
      },
      invalidatesTags: ["RentalRequest"],
    }),
    deleteRentalRequest: builder.mutation<
      RentalRequest,
      Partial<RentalRequest> & Pick<RentalRequest, "id">
    >({
      query: ({ id }) => {
        return {
          url: `rental-request/${id}`,
          method: "DELETE",
        };
      },
      invalidatesTags: ["RentalRequest"],
    }),
    updateRentalRequest: builder.mutation<
      RentalRequest,
      Partial<RentalRequest> & Pick<RentalRequest, "id">
    >({
      query: ({ id, ...patch }) => ({
        url: `rental-request/${id}`,
        method: "PUT",
        body: { ...patch, id },
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: RentalRequest } = await queryFulfilled;
        if (data && data.id) {
          dispatch(updateRentalRequest(data));
        }
      },
      transformResponse: (response: RentalRequest, meta, arg) => response,
      invalidatesTags: ["RentalRequest"],
    }),
    // Rentals
    getRental: builder.query<Rental, string | undefined>({
      query: (id) => ({
        url: `rental/${id}`,
      }),
      transformResponse: async (response: Rental, meta, arg) => {
        const assets = await queryAssetsFromBackend([
          {
            contractAddress: response.collection,
            tokenId: response.tokenId,
          },
        ]);
        if (assets) {
          return {
            ...response,
            request: {
              ...response.request,
              asset: assets.find(
                (asset) =>
                  asset.assetContractAddress?.toLowerCase() ===
                    response.collection?.toLowerCase() &&
                  asset.tokenId?.toLowerCase() === response.tokenId?.toLowerCase()
              ),
            },
          };
        }
        return response;
      },
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: Rental } = await queryFulfilled;
        dispatch(updateRentalRequests(rentalRequestAryToRentalRequests([data.request])));
        if (data.request.asset) {
          dispatch(updateAssetsFromListings(assetAryToAssets([data.request.asset])));
        }
      },
      providesTags: (result, error, queryParams) => [
        { type: "Rental" as const, id: result?.id || "" },
      ],
    }),
    getRentals: builder.query<Rental[], Partial<BackendRentalQueryParams>>({
      query: (queryParams) => ({
        url: `rental/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: async (
        response: { count: number; data: Rental[] },
        meta,
        arg
      ) => {
        const { data } = response;
        const rentals: Rental[] = [];
        if (data.length > 0) {
          const assets = await queryAssetsFromBackend(
            data.map((item) => ({
              contractAddress: item.collection,
              tokenId: item.tokenId,
            }))
          );
          if (assets) {
            for (let i = 0; i < data.length; i++) {
              rentals.push({
                ...data[i],
                request: {
                  ...data[i].request,
                  asset: assets.find(
                    (asset) =>
                      asset.assetContractAddress?.toLowerCase() ===
                        data[i].collection?.toLowerCase() &&
                      asset.tokenId?.toLowerCase() === data[i].tokenId?.toLowerCase()
                  ),
                },
              });
            }
          }
        }
        return rentals;
      },
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data: rentals }: { data: Rental[] } = await queryFulfilled;

        dispatch(
          updateRentalRequests(
            rentalRequestAryToRentalRequests(rentals.map((rental) => rental.request))
          )
        );

        const assets: Asset[] = [];
        rentals.forEach((rental) => {
          if (rental.request.asset) {
            assets.push({
              ...rental.request.asset,
            });
          }
        });
        dispatch(updateAssetsFromListings(assetAryToAssets(assets)));
      },
      providesTags: (result, error, queryParams) =>
        result
          ? [...result.map(({ id }) => ({ type: "Rental" as const, id })), "Rental"]
          : ["Rental"],
    }),
    createRental: builder.mutation<Rental, Rental>({
      query: (rental) => {
        return {
          url: `rental`,
          method: "POST",
          body: {
            contractRentalId: rental.contractRentalId,
            rentalRequestId: rental.request.id,
          },
        };
      },
      invalidatesTags: ["Rental"],
    }),
    deleteRental: builder.mutation<Rental, Partial<Rental> & Pick<Loan, "id">>({
      query: ({ id }) => {
        return {
          url: `rental/${id}`,
          method: "DELETE",
        };
      },
      invalidatesTags: ["Rental"],
    }),
    // COffers
    getCOffer: builder.query<COffer, string | undefined>({
      query: (id) => ({
        url: `coffer/${id}`,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: COffer } = await queryFulfilled;
        dispatch(updateCOffers(cofferAryToCOffers([data])));
      },
      providesTags: (result, error, queryParams) => [
        { type: "COffer" as const, id: result?.id || "" },
      ],
    }),
    getCOffers: builder.query<COffer[], Partial<BackendCOfferQueryParams>>({
      query: (queryParams) => ({
        url: `coffer/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: COffer[] } = await queryFulfilled;
        dispatch(updateCOffers(cofferAryToCOffers(data)));
      },
      transformResponse: (response: AllCOffersResponse, meta, arg) => response.data,
      providesTags: (result, error, queryParams) =>
        result
          ? [...result.map(({ id }) => ({ type: "COffer" as const, id })), "COffer"]
          : ["COffer"],
    }),
    createCOffer: builder.mutation<COffer, Partial<CreateCOffer>>({
      query: (body) => {
        return {
          url: `coffer`,
          method: "POST",
          body,
        };
      },
      invalidatesTags: ["COffer"],
    }),
    deleteCOffer: builder.mutation<COffer, Partial<COffer> & Pick<COffer, "id">>({
      query: ({ id }) => {
        return {
          url: `coffer/${id}`,
          method: "DELETE",
        };
      },
      invalidatesTags: ["COffer"],
    }),
    updateCOffer: builder.mutation<COffer, Partial<COffer> & Pick<COffer, "id">>({
      query: ({ id, ...patch }) => ({
        url: `coffer/${id}`,
        method: "PUT",
        body: { ...patch, id },
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const { data }: { data: COffer } = await queryFulfilled;
        if (data && data.id) {
          dispatch(updateCOffer(data));
        }
      },
      transformResponse: (response: COffer, meta, arg) => response,
      invalidatesTags: ["COffer"],
    }),
    createCollectionNotification: builder.mutation<Notification, Partial<Notification>>({
      query: (body) => ({
        url: `collection-notification`,
        method: "POST",
        body,
      }),
      transformResponse: (response: Notification, meta, arg) => response,
      invalidatesTags: ["Notification"],
    }),
    updateCollectionNotification: builder.mutation<
      Notification,
      { id: string; status: boolean }
    >({
      query: ({ id, status }) => ({
        url: `collection-notification/${id}/${status}`,
        method: "PUT",
      }),
      transformResponse: (response: Notification, meta, arg) => response,
      invalidatesTags: ["Notification"],
    }),
    // User Notifications
    getNotifications: builder.query<
      { data: Notification[]; count: number },
      Partial<BackendNotificationQueryParams>
    >({
      query: (queryParams) => ({
        url: `user-notification/all`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: { count: number; data: Notification[] }, meta, arg) =>
        response,
      providesTags: (result, error, queryParams) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Notification" as const, id })),
              "Notification",
            ]
          : ["Notification"],
    }),
    getUserNotifications: builder.query<
      { data: Notification[]; count: number },
      Partial<BackendMyNotificationQueryParams>
    >({
      query: (queryParams) => ({
        url: `user-notification/mine`,
        params: {
          ...standardQueryParams,
          ...queryParams,
        },
      }),
      transformResponse: (response: { count: number; data: Notification[] }, meta, arg) =>
        response,
      providesTags: (result, error, queryParams) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Notification" as const, id })),
              "Notification",
            ]
          : ["Notification"],
    }),
    updateUserNotification: builder.mutation<
      Notification,
      Partial<Notification> & Pick<Notification, "id">
    >({
      query: ({ id, ...patch }) => ({
        url: `user-notification/${id}`,
        method: "PUT",
        body: { ...patch, id },
      }),
      transformResponse: (response: Notification, meta, arg) => response,
      invalidatesTags: ["Notification"],
    }),
    readAllNotifications: builder.mutation({
      query: () => ({
        url: `user-notification/read-all`,
        method: "PUT",
      }),
      transformResponse: (response: boolean, meta, arg) => response,
      invalidatesTags: ["Notification"],
    }),
    // User
    getUser: builder.query<User, string | undefined>({
      query: (address) => ({
        url: `user/all`,
        params: { address },
      }),
      transformResponse: (response: AllUsersResponse, meta, arg) => response.data[0],
      providesTags: ["User"],
    }),
    // Wallet
    getWallet: builder.query<PlatformWalletInfo, string | undefined>({
      query: (walletAddress) => ({
        url: `wallet/${walletAddress}`,
      }),
      providesTags: ["PlatformWalletInfo"],
    }),
    // User
    getNftPrice: builder.query<NftPrice[], { collection: string; tokenId: string }>({
      query: ({ collection, tokenId }) => ({
        url: `nft/price/${collection}/${tokenId}`,
      }),
      providesTags: ["Asset"],
    }),
    // Nft Proxy
    getNftAssets: builder.query<
      BackendNftAssetsQueryResponse,
      BackendNftAssetsQueryParams
    >({
      query: (queryParams) => ({
        url: `nft/fetchAll`,
        params: queryParams,
      }),
      transformResponse: (
        response: {
          continuation: string;
          count: number;
          data: Asset[];
        },
        meta,
        arg
      ) => {
        const assets = response.data.map((asset: Asset) => {
          let wallet;
          if (asset.owner && asset.owner.address) {
            wallet = asset.owner.address;
          } else {
            wallet = "";
          }
          return {
            ...asset,
            wallet,
          };
        });
        return {
          assets,
          count: response.count,
          continuation: response.continuation,
        };
      },
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(updateAssetsFromBackend(data.assets));
        } catch (e) {
          console.info("GetNftAssets failing. Reverting to backup");
        }
      },
    }),
    getNftAsset: builder.query<
      Asset,
      {
        contractAddress: string;
        tokenId: string;
      }
    >({
      query: (queryParams) => ({
        url: `nft/detail/${queryParams.contractAddress}/${queryParams.tokenId}`,
      }),
      transformResponse: (asset: Asset, meta, arg) => {
        let wallet;
        if (asset.owner && asset.owner.address) {
          wallet = asset.owner.address;
        } else {
          wallet = "";
        }
        return {
          ...asset,
          wallet,
        };
      },
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(updateAssetsFromBackend([data]));
        } catch (e) {
          console.info("GetNftAsset failing. Reverting to backup");
        }
      },
    }),
    getNftCollections: builder.query<
      GetNftCollectionsResponse,
      GetNftCollectionsQueryParams
    >({
      query: (queryParams) => ({
        url: `collection/fetchAllByWallet`,
        params: {
          ...queryParams,
          limit: queryParams.limit ?? 50,
        },
      }),
    }),
    getTopCollections: builder.query<Collection[], boolean | undefined>({
      query: (trending) => ({
        url: `collection/top`,
        params: { trending },
      }),
      transformResponse: (response: { count: number; data: Collection[] }, meta, arg) =>
        response.data,
      providesTags: (result, error, queryParams) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Collection" as const, id })),
              "Collection",
            ]
          : ["Collection"],
    }),
    sendReport: builder.mutation<SendReport, Partial<SendReport>>({
      query: (body) => {
        return {
          url: `mail`,
          method: "POST",
          body,
        };
      },
      invalidatesTags: ["Mail"],
    }),
  }),
});

export const {
  useGetAssetQuery,
  useGetAssetsQuery,
  useGetCollectionsQuery,
  useGetCollectionsCountQuery,
  useGetTopCollectionsQuery,
  useLazyGetCollectionsQuery,
  useDeleteAssetMutation,
  useValidateNFTQuery,
  useGetListingsQuery,
  useLazyGetListingsQuery,
  useCreateRequestOffersListingMutation,
  useGetListingQuery,
  useDeleteListingMutation,
  useUpdateListingMutation,
  useResetPendingListingMutation,
  useGetLoansQuery,
  useLazyGetMyLoansQuery,
  useGetLoanQuery,
  useCreateLoanMutation,
  useDeleteLoanMutation,
  useResetPartialLoanMutation,
  useUpdateLoanStatusMutation,
  useGetTermsQuery,
  useGetTermQuery,
  useUpdateTermsMutation,
  useDeleteTermsMutation,
  useGetOffersQuery,
  useLazyGetMyOffersQuery,
  useGetOfferQuery,
  useCreateOfferMutation,
  useUpdateOfferMutation,
  useResetPendingOfferMutation,
  useDeleteOfferMutation,
  useGetWalletQuery,
  useGetUserNotificationsQuery,
  useReadAllNotificationsMutation,
  useGetUserQuery,
  useUpdateUserNotificationMutation,
  useGetNftPriceQuery,
  useGetNftAssetsQuery,
  useLazyGetNftAssetQuery,
  useLazyGetNftAssetsQuery,
  useGetNftAssetQuery,
  useLazyGetNftCollectionsQuery,
  useGetNftCollectionsQuery,
  useUpdateRentalRequestMutation,
  useGetRentalRequestsQuery,
  useLazyGetRentalRequestsQuery,
  useDeleteRentalRequestMutation,
  useCreateRentalMutation,
  useGetRentalsQuery,
  useSendReportMutation,
  useGetRentalQuery,
  useGetRentalRequestQuery,
  useDeleteRentalMutation,
  useCreateCOfferMutation,
  useGetCOffersQuery,
  useGetCOfferQuery,
  useUpdateCOfferMutation,
  useDeleteCOfferMutation,
  useCreateCollectionNotificationMutation,
  useUpdateCollectionNotificationMutation,
} = backendApi;

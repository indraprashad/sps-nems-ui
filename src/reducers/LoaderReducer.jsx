import { IS_LOADING, NOT_LOADING, IS_NOT_LOADING, STATE_CHANGE } from "./ActionTypes";

export const loaderReducer = (state, action) => {
  switch (action.type) {
    case IS_LOADING:
      return { ...action.payload };
    case NOT_LOADING:
      return { ...action.payload };
    default:
      return state;
  }
};

export const loaderValue = { isLoad: false };

export const loaderStateReducer = (state, action) => {
  if (action.type === IS_NOT_LOADING) {
    return action.payload;
  }
  return state;
};

export const commonReducer = (state, action) => {
  if (action.type === STATE_CHANGE) {
    return { ...action.payload };
  }
  return state;
};

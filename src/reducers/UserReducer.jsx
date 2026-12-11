import { LOGIN, LOGOUT } from './ActionTypes';

export const userReducer = (state, action) => {
  switch (action.type) {
    case LOGIN:
      return {authenticated: true, ...action.payload};
    case LOGOUT:
      return {};
    default:
      return state;
  }
};

const initialUser = {};
export { initialUser };

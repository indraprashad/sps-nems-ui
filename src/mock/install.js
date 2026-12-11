import axios from 'axios';
import { mockAdapter } from './adapter';

// Must be imported before anything calls axios.create(): instances copy
// axios.defaults at creation, so every client (ApiUtils, token refresh,
// offline-sync prefetch) then talks to the in-browser mock backend.
axios.defaults.adapter = mockAdapter;

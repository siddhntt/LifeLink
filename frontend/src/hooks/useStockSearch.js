import { useCallback, useRef, useState } from 'react';
import { bloodBankAPI } from '../services/endpoints';
import { errorMessage } from './useApi';

// Searches blood bank stock. Ignores an answer if a newer search has started since.
export function useStockSearch() {
  const [state, setState] = useState({ status: 'idle', results: [], error: '', query: null });
  const latest = useRef(0);

  const search = useCallback(async ({ group, place, radius }) => {
    const id = ++latest.current;
    const query = { group, place, radius };
    setState({ status: 'loading', results: [], error: '', query });
    try {
      const { data } = await bloodBankAPI.search({
        bloodGroup: group,
        latitude: place.latitude,
        longitude: place.longitude,
        radiusKm: radius,
      });
      if (id === latest.current) setState({ status: 'done', results: data.data || [], error: '', query });
    } catch (err) {
      if (id === latest.current) {
        setState({ status: 'error', results: [], error: errorMessage(err, 'We could not search right now. Please try again.'), query });
      }
    }
  }, []);

  return { ...state, search };
}

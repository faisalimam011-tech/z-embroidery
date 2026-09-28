import { createContext, useContext } from 'react';
export const DeleteModeContext = createContext(false);
export const useDeleteMode = () => useContext(DeleteModeContext);

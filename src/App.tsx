import { useStore } from './data/store'

export default function App() {
  const { state } = useStore()
  return <p>{state.employees.length} Mitarbeiter geladen.</p>
}

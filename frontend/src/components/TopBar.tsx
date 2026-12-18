import { SearchBox } from '../search/SearchBox'
import { UserMenu } from './UserMenu'
import './TopBar.css'

/** The bar above every signed-in page: search on the left, the person on the right. */
export function TopBar() {
  return (
    <header className="top-bar">
      <SearchBox />
      <UserMenu />
    </header>
  )
}

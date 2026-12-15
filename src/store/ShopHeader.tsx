import './ShopHeader.css'

const destinations = {
  store: 'Store',
  busts: 'Custom Busts',
  gallery: 'Gallery',
  wholesale: 'Wholesale',
}

export default function ShopHeader({ current }: { current: keyof typeof destinations }) {
  return <header className="shop-header">
    <a className="shop-brand" href="/store/">
      <img src="/Photoroom_20250521_195827.jpeg" alt="" width="36" height="36" />
      XYZ <span>by Leva LLC</span>
    </a>
    <nav aria-label="Shop">
      {Object.entries(destinations).map(([route, label]) =>
        <a key={route} href={'/'+route+'/'} aria-current={current === route ? 'page' : undefined}>{label}</a>
      )}
    </nav>
  </header>
}

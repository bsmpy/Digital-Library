import { FaSearch, FaTimes } from 'react-icons/fa'

export default function SearchField({ value, onChange, placeholder, helpText = '' }) {
  return (
    <div className="admin-search-panel panel-card">
      <div className="admin-search-box">
        <FaSearch aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        {value && (
          <button type="button" className="search-clear-btn" onClick={() => onChange('')} aria-label="Clear search">
            <FaTimes />
          </button>
        )}
      </div>
      {helpText && <small>{helpText}</small>}
    </div>
  )
}

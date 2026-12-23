import {
  ArrowRight,
  CirclePercent,
  Minus,
  MessageCircle,
  PackageOpen,
  Plus,
  Tag,
  X,
} from 'lucide-react'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'

const priceFormatter = new Intl.NumberFormat('fr-CI', {
  style: 'currency',
  currency: 'XOF',
  maximumFractionDigits: 0,
})

function ProductCard({ product, canContact, onOrder }) {
  const [quantity, setQuantity] = useState(1)
  const [imageFailed, setImageFailed] = useState(false)
  const [imageOpen, setImageOpen] = useState(false)
  const imageTriggerRef = useRef(null)
  const imageCloseButtonRef = useRef(null)
  const stock = Math.max(0, Math.floor(Number(product.stock) || 0))
  const outOfStock = stock === 0
  const quantityUnavailable = outOfStock || quantity > stock
  const stockMessage = outOfStock
    ? 'Cet article est en rupture de stock.'
    : quantity > stock
      ? `Il ne reste que ${stock} article${stock > 1 ? 's' : ''} en stock. Il n'est pas possible d'en commander ${quantity}.`
      : ''

  useEffect(() => {
    if (!imageOpen) return undefined

    const previousOverflow = document.body.style.overflow
    const imageTrigger = imageTriggerRef.current
    document.body.style.overflow = 'hidden'
    imageCloseButtonRef.current?.focus()

    function closeOnEscape(event) {
      if (event.key === 'Escape') setImageOpen(false)
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      document.body.style.overflow = previousOverflow
      imageTrigger?.focus()
    }
  }, [imageOpen])

  return (
    <article className="store-product-card">
      <div className="store-product-image-wrap">
        {product.image?.url && !imageFailed ? (
          <>
            <button
              ref={imageTriggerRef}
              className="store-product-image-trigger"
              type="button"
              aria-label={`Agrandir la photo de ${product.name}`}
              onClick={() => setImageOpen(true)}
            >
              <img
                className="store-product-image"
                src={product.image.url}
                alt={product.name}
                loading="lazy"
                onError={() => setImageFailed(true)}
              />
            </button>
            {imageOpen &&
              createPortal(
                <div
                  className="store-image-backdrop"
                  role="presentation"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                      setImageOpen(false)
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Tab') {
                      event.preventDefault()
                      imageCloseButtonRef.current?.focus()
                    }
                  }}
                >
                  <section
                    className="store-image-viewer"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Photo de ${product.name}`}
                  >
                    <button
                      ref={imageCloseButtonRef}
                      className="store-image-viewer-close"
                      type="button"
                      aria-label="Fermer la photo"
                      onClick={() => setImageOpen(false)}
                    >
                      <X aria-hidden="true" size={22} />
                    </button>
                    <img src={product.image.url} alt={product.name} />
                  </section>
                </div>,
                document.body,
              )}
          </>
        ) : (
          <div className="store-product-placeholder">
            <PackageOpen aria-hidden="true" size={35} strokeWidth={1.4} />
            <span>Photo à venir</span>
          </div>
        )}
      </div>

      <div className="store-product-content">
        {product.category && (
          <span className="store-product-tag">
            <Tag aria-hidden="true" size={12} />
            {product.category}
          </span>
        )}
        {product.promotion && (
          <span className="store-promotion-label">
            <CirclePercent aria-hidden="true" size={13} />
            {product.promotion.discountType === 'percentage'
              ? `-${product.promotion.discountValue}%`
              : `-${priceFormatter.format(
                  (Number(product.originalPrice) || 0) -
                    (Number(product.price) || 0),
                )}`}
            {' · '}
            {product.promotion.title}
          </span>
        )}
        <div className="store-product-title-row">
          <h3>{product.name}</h3>
          <span
            className={`store-stock-pill${outOfStock ? ' is-out' : ''}`}
          >
            {outOfStock ? 'Épuisé' : `${stock} disponible${stock > 1 ? 's' : ''}`}
          </span>
        </div>
        {product.description && (
          <p className="store-product-description">{product.description}</p>
        )}
        <div className="store-product-buy-row">
          <span className="store-product-prices">
            {product.promotion && (
              <del>{priceFormatter.format(Number(product.originalPrice) || 0)}</del>
            )}
            <span className="store-product-price">
              {priceFormatter.format(Number(product.price) || 0)}
            </span>
          </span>
          <div className="store-quantity-label">
            <label htmlFor={`quantity-${product._id}`}>Qté.</label>
            <div className="store-quantity-control">
              <button
                type="button"
                aria-label={`Diminuer la quantité de ${product.name}`}
                disabled={quantity <= 1}
                onClick={() =>
                  setQuantity((current) => Math.max(1, current - 1))
                }
              >
                <Minus aria-hidden="true" size={16} />
              </button>
              <input
                id={`quantity-${product._id}`}
                className="store-quantity-input"
                type="number"
                min="1"
                max={stock || undefined}
                step="1"
                value={quantity}
                aria-invalid={quantityUnavailable}
                onChange={(event) =>
                  setQuantity(
                    Math.max(1, Math.floor(Number(event.target.value) || 1)),
                  )
                }
              />
              <button
                type="button"
                aria-label={`Augmenter la quantité de ${product.name}`}
                disabled={outOfStock || quantity >= stock}
                onClick={() =>
                  setQuantity((current) => Math.min(stock, current + 1))
                }
              >
                <Plus aria-hidden="true" size={16} />
              </button>
            </div>
          </div>
        </div>
        {stockMessage && (
          <p className="store-stock-warning" role="alert">
            {stockMessage}
          </p>
        )}
        <button
          className="store-order-button"
          type="button"
          disabled={!canContact || quantityUnavailable}
          onClick={() => onOrder(product, quantity)}
        >
          <MessageCircle aria-hidden="true" size={17} />
          <span>
            {!canContact
              ? 'Contact indisponible'
              : outOfStock
                ? 'Indisponible'
                : quantityUnavailable
                  ? 'Quantité indisponible'
                  : 'Commander sur WhatsApp'}
          </span>
          <ArrowRight aria-hidden="true" size={16} />
        </button>
      </div>
    </article>
  )
}

export default ProductCard

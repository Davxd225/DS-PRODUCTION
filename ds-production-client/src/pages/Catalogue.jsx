import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Flower2,
  Gem,
  House,
  PackageOpen,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  Tags,
  UserRound,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api, getErrorMessage } from '../api.js'
import { getCategorySlug } from '../categorySlug.js'
import { applyBestPromotion } from '../promotionPricing.js'
import BrandLogo from '../components/BrandLogo.jsx'
import CustomerNameDialog from '../components/CustomerNameDialog.jsx'
import ProductCard from '../components/ProductCard.jsx'
import StoreBusinessDetails from '../components/StoreBusinessDetails.jsx'
import StoreSocialLinks from '../components/StoreSocialLinks.jsx'
import {
  readCustomerProfile,
  saveCustomerProfile as persistCustomerProfile,
  saveOrderHistoryEntry,
} from '../customerData.js'
import {
  DEFAULT_STORE_SETTINGS,
  useStoreSettings,
} from '../storeSettings.js'
import '../storefront.css'

const currentYear = new Date().getFullYear()
const priceFormatter = new Intl.NumberFormat('fr-CI', {
  style: 'currency',
  currency: 'XOF',
  maximumFractionDigits: 0,
})

function renderCategoryFallbackIcon(category, isAllProducts) {
  if (isAllProducts) {
    return <Tag aria-hidden="true" size={22} strokeWidth={1.6} />
  }

  const normalizedCategory = category.toLocaleLowerCase('fr')
  if (/parfum|beaute|soin|cosmet/.test(normalizedCategory)) {
    return <Sparkles aria-hidden="true" size={22} strokeWidth={1.6} />
  }
  if (/bijou|accessoir|collier|bracelet/.test(normalizedCategory)) {
    return <Gem aria-hidden="true" size={22} strokeWidth={1.6} />
  }
  if (/fleur|cheveu|nature|corps/.test(normalizedCategory)) {
    return <Flower2 aria-hidden="true" size={22} strokeWidth={1.6} />
  }
  return <Tags aria-hidden="true" size={22} strokeWidth={1.6} />
}

function CategoryIcon({ category, imageUrl, isAllProducts }) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <span className="store-category-icon">
      {imageUrl && !imageFailed ? (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        renderCategoryFallbackIcon(category, isAllProducts)
      )}
    </span>
  )
}

function Catalogue() {
  const searchInputRef = useRef(null)
  const location = useLocation()
  const { slug: categorySlug } = useParams()
  const { settings: storeSettings } = useStoreSettings()
  const whatsappPhone = storeSettings.whatsappPhone.replace(/\D/g, '')
  const [products, setProducts] = useState(null)
  const [promotions, setPromotions] = useState([])
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [customerProfile, setCustomerProfile] = useState(readCustomerProfile)
  const [orderNotice, setOrderNotice] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [pendingOrder, setPendingOrder] = useState(null)
  const customer = customerProfile.customer

  useEffect(() => {
    if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [location.hash, location.pathname])

  useEffect(() => {
    let active = true

    api
      .get('/products')
      .then(({ data }) => {
        if (active) setProducts(data)
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError))
      })

    api
      .get('/promotions/active')
      .then(({ data }) => {
        if (active) setPromotions(data)
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError))
      })

    return () => {
      active = false
    }
  }, [])

  const productCategories = useMemo(
    () =>
      [
        ...new Set(
          (products || [])
            .map((product) => product.category?.trim())
            .filter(Boolean),
        ),
      ],
    [products],
  )
  const categoryOptions = useMemo(
    () => ['Tout', ...productCategories],
    [productCategories],
  )
  const selectedCategory = categorySlug
    ? productCategories.find((item) => getCategorySlug(item) === categorySlug)
    : null
  const categoryNotFound = Boolean(
    categorySlug && products !== null && !selectedCategory,
  )

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('fr')
    return (products || []).filter((product) => {
      const matchesCategory =
        !categorySlug || product.category?.trim() === selectedCategory
      const searchableText =
        `${product.name} ${product.description || ''} ${product.category || ''}`.toLocaleLowerCase(
          'fr',
        )
      return matchesCategory && searchableText.includes(normalizedQuery)
    })
  }, [categorySlug, products, query, selectedCategory])
  const promotedProducts = useMemo(
    () => visibleProducts.map((product) => applyBestPromotion(product, promotions)),
    [promotions, visibleProducts],
  )

  function focusSearch() {
    document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' })
    window.setTimeout(() => searchInputRef.current?.focus(), 250)
  }

  function openWhatsAppOrder(
    product,
    quantity,
    customerDetails,
    profileWarning = '',
  ) {
    const unitPrice = Number(product.price) || 0
    const total = unitPrice * quantity
    const createdAt = new Date()
    const orderReference = `ORT-${createdAt
      .getTime()
      .toString(36)
      .toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
    const customerName =
      `${customerDetails.firstName} ${customerDetails.lastName}`.trim()
    const historyWarning = saveOrderHistoryEntry({
      id: orderReference,
      productName: product.name,
      category: product.category?.trim() || '',
      quantity,
      unitPrice,
      total,
      createdAt: createdAt.toISOString(),
    })
    setOrderNotice(
      [
        profileWarning,
        historyWarning ||
          'Votre commande est notée dans l’historique de cet appareil. La confirmation se fait directement sur WhatsApp.',
      ]
        .filter(Boolean)
        .join(' '),
    )
    const message = [
      storeSettings.whatsappMessage.trim() ||
        DEFAULT_STORE_SETTINGS.whatsappMessage,
      `Référence : ${orderReference}`,
      `Date : ${new Intl.DateTimeFormat('fr-CI', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(createdAt)}`,
      `Nom du client : ${customerName}`,
      `Article : ${product.name}`,
      ...(product.category?.trim()
        ? [`Catégorie : ${product.category.trim()}`]
        : []),
      `Quantité : ${quantity}`,
      `Prix unitaire : ${priceFormatter.format(unitPrice)}`,
      ...(product.promotion
        ? [
            `Promotion appliquée : ${product.promotion.title}`,
            `Économie : ${priceFormatter.format(
              (Number(product.originalPrice) || 0) - unitPrice,
            )}`,
          ]
        : []),
      `Total : ${priceFormatter.format(total)}`,
      'Merci de confirmer la disponibilité et les modalités de livraison et de paiement.',
    ].join('\n')
    const url = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  function beginOrder(product, quantity) {
    setOrderNotice('')
    if (!customer) {
      setPendingOrder({ product, quantity })
      setDialogOpen(true)
      return
    }
    openWhatsAppOrder(product, quantity, customer)
  }

  function closeCustomerDialog() {
    setDialogOpen(false)
    setPendingOrder(null)
  }

  function saveCustomerProfile(customerDetails) {
    const savedCustomer = {
      firstName: customerDetails.firstName,
      lastName: customerDetails.lastName,
    }
    const warning = persistCustomerProfile(savedCustomer)

    setCustomerProfile({ customer: savedCustomer, warning })
    setDialogOpen(false)

    if (pendingOrder) {
      openWhatsAppOrder(
        pendingOrder.product,
        pendingOrder.quantity,
        savedCustomer,
        warning,
      )
    } else {
      setOrderNotice(warning || 'Votre nom a été mis à jour.')
    }
    setPendingOrder(null)
  }

  return (
    <main className="storefront" id="accueil">
      <header className="store-header">
        <Link className="store-brand" to="/" aria-label="DS PRODUCTION, accueil">
          <BrandLogo className="brand-logo store-brand-logo" />
        </Link>

        <nav className="store-desktop-nav" aria-label="Navigation principale">
          <Link className={!categorySlug ? 'is-current' : ''} to="/">
            <span>Accueil</span>
            <span className="store-nav-arabic" lang="ar" dir="rtl">الرئيسية</span>
          </Link>
          <Link
            className={categorySlug ? 'is-current' : ''}
            to="/boutique"
          >
            <span>Boutique</span>
            <span className="store-nav-arabic" lang="ar" dir="rtl">المتجر</span>
          </Link>
          <Link to="/#comment-commander">
            <span>Comment commander</span>
            <span className="store-nav-arabic" lang="ar" dir="rtl">كيفية الطلب</span>
          </Link>
        </nav>

        <div className="store-header-actions">
          <button
            className="store-icon-button"
            type="button"
            aria-label="Rechercher un article"
            onClick={focusSearch}
          >
            <Search aria-hidden="true" size={19} />
          </button>
          <Link className="store-profile-button" to="/profil">
            <UserRound aria-hidden="true" size={18} />
            <span>{customer ? `Bonjour ${customer.firstName}` : 'Mon profil'}</span>
          </Link>
        </div>
      </header>

      {categorySlug ? (
        <section
          className="store-category-page-intro"
          aria-labelledby="category-page-title"
        >
          <Link className="store-inline-link" to="/boutique">
            <ArrowLeft aria-hidden="true" size={15} />
            Retour à la boutique
          </Link>
          <p className="store-eyebrow">Univers DS PRODUCTION</p>
          <h1 id="category-page-title">
            {selectedCategory ||
              (products === null ? 'Chargement…' : 'Catégorie introuvable')}
          </h1>
          <p>
            {selectedCategory
              ? `Découvrez les articles de la catégorie ${selectedCategory}.`
              : products === null
                ? 'Chargement des articles…'
                : 'Cette catégorie n’est plus disponible.'}
          </p>
        </section>
      ) : (
        <>
          <section className="store-hero">
            <div className="store-hero-copy">
              <p className="store-eyebrow">
                <span />
                {storeSettings.heroEyebrow}
              </p>
              <div className="store-arabic-signature">
                <span lang="ar" dir="rtl">عطور شرقية • مسك • بخور</span>
                <span>Parfums orientaux • musc • encens</span>
              </div>
              <h1>
                {storeSettings.heroTitleLine}
                <br />
                <em>{storeSettings.heroTitleEmphasis}</em>
              </h1>
              <p className="store-hero-description">
                {storeSettings.heroDescription}
              </p>
              <div className="store-hero-actions">
                <Link className="store-primary-button" to="/boutique">
                  {storeSettings.heroPrimaryLabel}
                  <ArrowRight aria-hidden="true" size={17} />
                </Link>
                <a className="store-text-link" href="#comment-commander">
                  {storeSettings.heroSecondaryLabel}
                  <ArrowDown aria-hidden="true" size={15} />
                </a>
              </div>
              <div className="store-hero-note">
                <button
                  className="store-online-dot"
                  type="button"
                  aria-label="Voir les étapes de commande"
                  onClick={() =>
                    document
                      .getElementById('comment-commander')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                />
                <span>{storeSettings.heroNote}</span>
              </div>
            </div>
            <aside className="store-hero-art" aria-hidden="true">
              <div className="store-hero-art-card">
                <div className="store-hero-art-topline">
                  <span>L’ART DES ESSENCES</span>
                  <span className="store-hero-art-mark">DS</span>
                </div>
                <div className="store-hero-bottle">
                  <span className="store-hero-bottle-cap" />
                  <span className="store-hero-bottle-neck" />
                  <span className="store-hero-bottle-body">
                    <span className="store-hero-bottle-label">
                      <span lang="ar" dir="rtl">عطر</span>
                      <span>Parfum</span>
                    </span>
                  </span>
                </div>
                <div className="store-hero-art-bottom">
                  <span><b lang="ar" dir="rtl">مسك</b><small>Musc</small></span>
                  <i />
                  <span><b lang="ar" dir="rtl">بخور</b><small>Encens</small></span>
                </div>
              </div>
            </aside>
          </section>

          <section
            className="store-category-section"
            aria-labelledby="category-title"
          >
            <div className="store-section-heading store-category-heading">
              <div>
                <p className="store-eyebrow">Prenez le temps de choisir</p>
                <h2 id="category-title">Parcourir par univers</h2>
                <p className="store-arabic-caption" lang="ar" dir="rtl">
                  تصفّح حسب الفئة
                </p>
              </div>
              <Link className="store-inline-link" to="/boutique">
                Tous les articles <ArrowRight aria-hidden="true" size={15} />
              </Link>
            </div>
            <div className="store-category-list">
              {categoryOptions.map((item, index) => {
                const isAllProducts = index === 0
                const categoryImageUrl = isAllProducts
                  ? null
                  : products?.find(
                      (product) =>
                        product.category?.trim() === item &&
                        product.image?.url,
                    )?.image?.url
                const count = isAllProducts
                  ? products?.length || 0
                  : products?.filter((product) => product.category?.trim() === item)
                      .length || 0
                const isSelected = isAllProducts
                  ? !categorySlug
                  : getCategorySlug(item) === categorySlug

                return (
                  <Link
                    className={`store-category-item${isSelected ? ' is-selected' : ''}`}
                    key={`${isAllProducts ? 'all' : getCategorySlug(item)}-${index}`}
                    to={
                      isAllProducts
                        ? '/'
                        : `/categorie/${getCategorySlug(item)}`
                    }
                    aria-current={isSelected ? 'page' : undefined}
                  >
                    <CategoryIcon
                      category={item}
                      imageUrl={categoryImageUrl}
                      isAllProducts={isAllProducts}
                    />
                    <span className="store-category-name">{item}</span>
                    <span className="store-category-count">
                      {count} article(s)
                    </span>
                  </Link>
                )
              })}
            </div>
          </section>
        </>
      )}

      <section className="store-catalogue-section" id="catalogue">
        <div className="store-section-heading store-catalogue-heading">
          <div>
            <p className="store-eyebrow">La sélection DS PRODUCTION</p>
            <h2>
              {categorySlug
                ? selectedCategory
                  ? 'Les articles'
                  : 'Catégorie introuvable'
                : 'À découvrir'}
            </h2>
            <p className="store-section-description">
              {selectedCategory
                ? `Tous les articles de la catégorie ${selectedCategory}.`
                : 'Chaque article peut être commandé directement sur WhatsApp.'}
            </p>
          </div>
          {products && (
            <span className="store-count-badge">
              {visibleProducts.length} article{visibleProducts.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <div className="store-catalogue-controls">
          <label className="store-search">
            <Search aria-hidden="true" size={18} />
            <span className="sr-only">Rechercher un article</span>
            <input
              ref={searchInputRef}
              type="search"
              placeholder="Que recherchez-vous ?"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {!categorySlug && (
            <div className="store-filter-list" aria-label="Filtrer les articles">
              {categoryOptions.map((item, index) => {
                const isAllProducts = index === 0
                const isSelected = isAllProducts
                  ? !categorySlug
                  : getCategorySlug(item) === categorySlug

                return (
                  <Link
                    className={`store-filter-chip${isSelected ? ' is-selected' : ''}`}
                    key={`${isAllProducts ? 'all' : getCategorySlug(item)}-${index}`}
                    to={
                      isAllProducts
                        ? '/'
                        : `/categorie/${getCategorySlug(item)}`
                    }
                    aria-current={isSelected ? 'page' : undefined}
                  >
                    {item}
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {customerProfile.warning && (
          <p className="store-storage-warning" role="status">
            {customerProfile.warning}
          </p>
        )}
        {orderNotice && (
          <p className="store-profile-hint" role="status">
            {orderNotice}{' '}
            <Link to="/profil">Voir mon profil et mes demandes</Link>
          </p>
        )}
        {!whatsappPhone && (
          <p className="store-storage-warning" role="alert">
            Les commandes WhatsApp ne sont pas encore configurées pour cette
            boutique.
          </p>
        )}
        {error && <p className="store-error" role="alert">{error}</p>}
        {products === null && !error && (
          <p className="store-loading">Chargement des articles…</p>
        )}
        {categoryNotFound && (
          <div className="store-empty-state">
            <span className="store-empty-icon">
              <PackageOpen aria-hidden="true" size={28} />
            </span>
            <h3>Cette catégorie n’est plus disponible.</h3>
            <p>Consultez toutes les catégories et les articles de la boutique.</p>
            <Link className="store-inline-link" to="/boutique">
              Voir tous les articles <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>
        )}
        {products && !categorySlug && products.length === 0 && (
          <div className="store-empty-state">
            <span className="store-empty-icon">
              <PackageOpen aria-hidden="true" size={28} />
            </span>
            <p className="store-eyebrow">Un peu de patience</p>
            <h3>Les nouveautés arrivent bientôt.</h3>
            <p>
              La sélection de la boutique sera bientôt disponible ici.
              Revenez découvrir les prochains articles DS PRODUCTION.
            </p>
          </div>
        )}
        {products && !categoryNotFound && products.length > 0 && visibleProducts.length === 0 && (
          <div className="store-empty-state store-empty-compact">
            <h3>Aucun article trouvé.</h3>
            <p>Essayez un autre mot-clé ou consultez une autre catégorie.</p>
          </div>
        )}
        {visibleProducts.length > 0 && (
          <div className="store-product-grid">
            {promotedProducts.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                canContact={Boolean(whatsappPhone)}
                onOrder={beginOrder}
              />
            ))}
          </div>
        )}
      </section>

      {!categorySlug && (
        <section className="store-how-section" id="comment-commander">
          <div className="store-how-intro">
            <p className="store-eyebrow">C’est tout simple</p>
            <h2>Comment commander ?</h2>
            <p className="store-arabic-caption" lang="ar" dir="rtl">
              كيفية الطلب
            </p>
            <p>
              Le site vous met en contact avec la boutique. La confirmation, le
              paiement et la livraison se font directement avec la patronne.
            </p>
          </div>
          <div className="store-steps">
            <article className="store-step">
              <span className="store-step-number">01</span>
              <button
                className="store-step-icon"
                type="button"
                aria-label="Parcourir les articles"
                onClick={focusSearch}
              >
                <ShoppingBag aria-hidden="true" size={21} />
              </button>
              <h3>Choisissez votre article</h3>
              <p>Sélectionnez un article et indiquez la quantité souhaitée.</p>
            </article>
            <article className="store-step">
              <span className="store-step-number">02</span>
              <Link
                className="store-step-icon"
                to="/profil"
                aria-label="Consulter mon profil"
              >
                <UserRound aria-hidden="true" size={21} />
              </Link>
              <h3>Présentez-vous</h3>
              <p>
                Lors de votre première commande, renseignez votre nom et votre
                prénom. Ils seront repris ensuite sur cet appareil.
              </p>
            </article>
            <article className="store-step">
              <span className="store-step-number">03</span>
              {whatsappPhone ? (
                <a
                  className="store-step-icon"
                  href={`https://wa.me/${whatsappPhone}?text=${encodeURIComponent(
                    'Bonjour, je souhaite obtenir un renseignement sur la boutique.',
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Contacter la boutique sur WhatsApp"
                >
                  <Sparkles aria-hidden="true" size={21} />
                </a>
              ) : (
                <button
                  className="store-step-icon"
                  type="button"
                  aria-label="Parcourir les articles avant de contacter la boutique"
                  onClick={focusSearch}
                >
                  <Sparkles aria-hidden="true" size={21} />
                </button>
              )}
              <h3>Échangez sur WhatsApp</h3>
              <p>
                Votre demande est préremplie. La patronne confirme la
                disponibilité et les modalités avec vous.
              </p>
            </article>
          </div>
        </section>
      )}

      {!categorySlug && (
        <section className="store-help-section">
          <div className="store-help-card">
            <div className="store-help-icon">
              <Flower2 aria-hidden="true" size={26} />
            </div>
            <div>
              <p className="store-eyebrow">À votre rythme</p>
              <h2>Besoin d’un conseil ?</h2>
              <p>
                Parcourez les articles et leurs détails, puis choisissez ce qui
                vous convient.
              </p>
            </div>
            <Link className="store-secondary-button" to="/#catalogue">
              Voir les articles
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </section>
      )}

      <footer className="store-footer">
        <Link className="store-brand store-footer-brand" to="/">
          <BrandLogo className="brand-logo store-footer-logo" />
        </Link>
        <p>
          Le paiement et la livraison sont convenus directement avec la
          boutique.
        </p>
        <div className="store-footer-links">
          <StoreBusinessDetails />
          <StoreSocialLinks />
          <Link className="store-owner-link" to="/admin/login">
            Espace propriétaire
          </Link>
        </div>
        <span className="store-copyright">© {currentYear} DS PRODUCTION</span>
      </footer>

      <nav className="store-mobile-dock" aria-label="Navigation mobile">
        <Link to="/">
          <House aria-hidden="true" size={19} />
          <span>Accueil</span>
        </Link>
        <Link
          className={categorySlug ? 'is-current' : ''}
          to="/boutique"
        >
          <ShoppingBag aria-hidden="true" size={19} />
          <span>Boutique</span>
        </Link>
        <Link to="/profil">
          <UserRound aria-hidden="true" size={19} />
          <span>Mon profil</span>
        </Link>
      </nav>

      {dialogOpen && (
        <CustomerNameDialog
          initialCustomer={customer}
          orderPending={Boolean(pendingOrder)}
          storageWarning={customerProfile.warning}
          onClose={closeCustomerDialog}
          onSubmit={saveCustomerProfile}
        />
      )}
    </main>
  )
}

export default Catalogue

const { createApp } = Vue
const API_BASE_URL = 'https://course-work-backend.onrender.com/api'

function getCartId() {
  let cartId = localStorage.getItem('aftaclass-cart-id')

  if (!cartId) {
    cartId = window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID()
      : `cart-${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem('aftaclass-cart-id', cartId)
  }

  return cartId
}

createApp({
  data() {
    return {
      page: 'home',
      cartId: getCartId(),
      lessons: [],
      cartItems: [],
      searchQuery: '',
      selectedSubject: '',
      maxPrice: 100,
      minSeats: 0,
      sortBy: 'price',
      sortOrder: 'asc',
      userName: '',
      lastOrder: { userName: '', lessons: [] },
      loading: true,
      checkingOut: false,
      errorMessage: ''
    }
  },
  computed: {
    subjects() {
      return [...new Set(this.lessons.map((lesson) => lesson.subject))]
    },
    filteredLessons() {
      const query = this.searchQuery.trim().toLowerCase()
      const filtered = this.lessons.filter((lesson) => {
        const searchableDetails = [
          lesson.title,
          lesson.subject,
          lesson.description,
          lesson.instructor,
          lesson.location,
          lesson.availableSeats,
          lesson.price,
          this.formatPrice(lesson.price)
        ].join(' ').toLowerCase()

        const matchesSubject = !this.selectedSubject || lesson.subject === this.selectedSubject
        const matchesPrice = lesson.price <= this.maxPrice
        const matchesSeats = lesson.availableSeats >= this.minSeats
        const matchesQuery = !query || searchableDetails.includes(query)

        return matchesSubject && matchesPrice && matchesSeats && matchesQuery
      })

      return filtered.sort((first, second) => {
        let comparison

        switch (this.sortBy) {
          case 'price':
            comparison = first.price - second.price
            break
          case 'seats':
            comparison = first.availableSeats - second.availableSeats
            break
          case 'location':
            comparison = (first.location || '').localeCompare(second.location || '', undefined, { sensitivity: 'base' })
            break
          default:
            return 0
        }

        return this.sortOrder === 'desc' ? -comparison : comparison
      })
    }
  },
  async mounted() {
    await Promise.all([this.loadLessons(), this.loadCart()])
  },
  methods: {
    async request(url, options = {}) {
      const response = await fetch(`${API_BASE_URL}${url.replace(/^\/api/, '')}`, {
        ...options,
        headers: {
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...options.headers
        }
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'The request could not be completed.')
      }

      return result
    },
    async loadLessons() {
      this.loading = true
      try {
        this.lessons = await this.request('/api/lessons')
      } catch (error) {
        this.errorMessage = error.message
      } finally {
        this.loading = false
      }
    },
    async loadCart() {
      try {
        const result = await this.request(`/api/cart/${encodeURIComponent(this.cartId)}`)
        this.cartItems = result.items
      } catch (error) {
        this.errorMessage = error.message
      }
    },
    async addToCart(lessonId) {
      this.errorMessage = ''
      try {
        const result = await this.request(`/api/cart/${encodeURIComponent(this.cartId)}/items`, {
          method: 'POST',
          body: JSON.stringify({ lessonId })
        })
        this.cartItems = result.items
        this.syncLessonSeats(result.items)
      } catch (error) {
        this.errorMessage = error.message
        await this.loadLessons()
      }
    },
    async removeFromCart(lessonId) {
      this.errorMessage = ''
      try {
        const result = await this.request(
          `/api/cart/${encodeURIComponent(this.cartId)}/items/${lessonId}`,
          { method: 'DELETE' }
        )
        this.cartItems = result.items
        await this.loadLessons()
      } catch (error) {
        this.errorMessage = error.message
      }
    },
    async showCart() {
      this.errorMessage = ''
      await this.loadCart()
      this.page = 'cart'
    },
    async checkout() {
      this.errorMessage = ''
      this.checkingOut = true

      try {
        const order = await this.request(`/api/checkout/${encodeURIComponent(this.cartId)}`, {
          method: 'POST',
          body: JSON.stringify({ userName: this.userName })
        })
        this.lastOrder = order
        this.cartItems = []
        order.lessons.forEach((bookedLesson) => {
          const lesson = this.lessons.find((item) => item.id === bookedLesson.id)
          if (lesson) lesson.availableSeats = bookedLesson.remainingSeats
        })
        this.page = 'success'
      } catch (error) {
        this.errorMessage = error.message
        await Promise.all([this.loadCart(), this.loadLessons()])
      } finally {
        this.checkingOut = false
      }
    },
    cartQuantity(lessonId) {
      const cartItem = this.cartItems.find((lesson) => lesson.id === lessonId)
      return cartItem ? cartItem.quantity : 0
    },
    syncLessonSeats(cartItems) {
      cartItems.forEach((cartItem) => {
        const lesson = this.lessons.find((item) => item.id === cartItem.id)
        if (lesson) lesson.availableSeats = cartItem.availableSeats
      })
    },
    formatPrice(amount) {
      return new Intl.NumberFormat('en-MU', {
        style: 'currency',
        currency: 'MUR',
        maximumFractionDigits: 0
      }).format(amount)
    },
    scrollToCourses() {
      document.getElementById('course-section').scrollIntoView({ behavior: 'smooth' })
    },
    goHome() {
      this.errorMessage = ''
      this.page = 'home'
    }
  }
}).mount('#app')

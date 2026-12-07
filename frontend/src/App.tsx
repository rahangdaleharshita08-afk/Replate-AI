import './App.css'
import { useState } from 'react'

function App() {
  const [showLogin, setShowLogin] = useState(false)
  return (
    <div className="app">
      <nav className="navbar">
        <h2>🥗 RePlate AI</h2>
        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#features">Features</a>
          <button onClick={() => setShowLogin(true)}>
            Login / Register
          </button>
        </div>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <p className="tag">♻️ AI Powered Food Redistribution</p>
          <h1>Save Food.<br />Share Hope.</h1>
          <p>
            Connecting food donors, NGOs and volunteers
            to reduce food waste and fight hunger.
          </p>
          <button className="primary-btn">Get Started →</button>
        </div>
        <div className="hero-visual">
          <div className="food-circle">
            <span>🥗</span>
          </div>

          <div className="floating-card card-one">
            <span>🍱</span>
            <div>
              <strong>Food Saved!</strong>
              <small>Waste reduced</small>
            </div>
          </div>

          <div className="floating-card card-two">
            <span>🌱</span>
            <div>
              <strong>Save Our Planet</strong>
              <small>One meal at a time</small>
            </div>
          </div>

          <div className="decor decor-one">✦</div>
          <div className="decor decor-two">✿</div>
        </div>
      </section>

      <section className="stats" id="features">
        <div><h2>0+</h2><p>Food Donations</p></div>
        <div><h2>0+</h2><p>NGO Partners</p></div>
        <div><h2>0 kg</h2><p>Food Rescued</p></div>
        <div><h2>0+</h2><p>Volunteers</p></div>
      </section>

      <section className="about" id="about">
        <h2>How RePlate AI Works</h2>
        <p>Technology meets kindness to reduce food waste.</p>

        <div className="feature-cards">
          <div className="feature-card">
            <h3>🍱 Donate Food</h3>
            <p>Restaurants and canteens list their surplus food.</p>
          </div>
          <div className="feature-card">
            <h3>🤝 Connect NGOs</h3>
            <p>NGOs discover available food donations.</p>
          </div>
          <div className="feature-card">
            <h3>🚚 Rescue Food</h3>
            <p>Volunteers help coordinate food collection.</p>
          </div>
        </div>
      </section>


      <section className="food-section">
        <p className="section-tag">FOOD RESCUE</p>
        <h2>Every Meal Deserves a Second Chance</h2>
        <p className="section-description">
          Connect surplus food with people who need it.
        </p>

        <div className="food-grid">
          <div className="food-card">
            <img src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600" alt="Healthy food bowl" />
            <div className="food-info">
              <h3>Fresh Healthy Meals</h3>
              <p>Nutritious surplus meals ready for redistribution.</p>
              <span>🥗 Food Donation</span>
            </div>
          </div>

          <div className="food-card">
            <img src="https://images.unsplash.com/photo-1547592180-85f173990554?w=600" alt="Fresh vegetables" />
            <div className="food-info">
              <h3>Fresh Vegetables</h3>
              <p>Help rescue fresh produce before it goes to waste.</p>
              <span>🥦 Fresh Produce</span>
            </div>
          </div>

          <div className="food-card">
            <img src="https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600" alt="Fresh bread" />
            <div className="food-info">
              <h3>Bakery Surplus</h3>
              <p>Share extra bakery items with nearby communities.</p>
              <span>🍞 Bakery Items</span>
            </div>
          </div>
        </div>
      </section>

      {showLogin && (
        <div className="login-overlay">
          <div className="login-box">
            <button
              className="close-btn"
              onClick={() => setShowLogin(false)}
            >
              ✕
            </button>

            <h2>Welcome to RePlate AI 🥗</h2>
            <p>Login to continue your food rescue journey.</p>

            <form onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="Enter your email" required />
              <input type="password" placeholder="Enter your password" required />

              <select required>
                <option value="">Select your role</option>
                <option value="donor">Food Donor</option>
                <option value="ngo">NGO</option>
                <option value="volunteer">Volunteer</option>
              </select>

              <button type="submit" className="primary-btn">
                Login
              </button>
            </form>

            <p className="register-text">
              New to RePlate AI? <strong>Register here</strong>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
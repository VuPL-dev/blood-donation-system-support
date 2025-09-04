import { FaMapMarkerAlt, FaPhoneAlt, FaEnvelope, FaFacebook, FaTwitter, FaInstagram, FaHeart, FaClock, FaHandHoldingHeart } from 'react-icons/fa';
import logo from '../assets/logo.jpg'; // Replace with SVG if available

const Footer = () => {
  return (
    <footer className="bg-black text-white pt-16 pb-8 mt-auto relative">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 border-b border-pink-200 pb-12">
          {/* About/Mission */}
          <div className="flex flex-col items-start">
            <div className="flex items-center mb-4">
              <img src={logo} alt="Logo Dòng Máu Lạc Việt" className="h-14 w-auto rounded bg-white shadow p-1 mr-3" />
              <span className="text-2xl font-extrabold text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)] tracking-wide">Dòng Máu Lạc Việt</span>
            </div>
            <p className="text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)] mb-4 max-w-xs">
              Mỗi giọt máu hiến tặng là một sinh mệnh được cứu sống. Hãy chung tay vì một cộng đồng khỏe mạnh và nhân ái.
            </p>
            <span className="inline-flex items-center text-white font-semibold drop-shadow-[0_2px_2px_rgba(0,0,0,1)]"><FaHandHoldingHeart className="mr-2 text-red-300" /> Sẻ chia - Hy vọng - Sống khỏe</span>
          </div>
          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-bold mb-6 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)]">Liên Kết Nhanh</h3>
            <ul className="space-y-3">
              <li><a href="/about" className="text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)] hover:text-yellow-200 transition-colors" aria-label="Về chúng tôi">Về Chúng Tôi</a></li>
              <li><a href="/events" className="text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)] hover:text-yellow-200 transition-colors" aria-label="Sự kiện hiến máu">Sự Kiện Hiến Máu</a></li>
              <li><a href="/blog" className="text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)] hover:text-yellow-200 transition-colors" aria-label="Tin tức">Tin Tức</a></li>
              <li><a href="/register" className="text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)] hover:text-yellow-200 transition-colors" aria-label="Đăng ký hiến máu">Đăng Ký Hiến Máu</a></li>
            </ul>
          </div>
          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-bold mb-6 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)]">Liên Hệ</h3>
            <ul className="space-y-4 text-white">
              <li className="flex items-center drop-shadow-[0_2px_2px_rgba(0,0,0,1)]"><FaMapMarkerAlt className="text-red-300 mr-3" aria-label="Địa chỉ" />7 Đ. D1, Long Thạnh Mỹ, Thủ Đức, Hồ Chí Minh 700000, Việt Nam</li>
              <li className="flex items-center drop-shadow-[0_2px_2px_rgba(0,0,0,1)]"><FaEnvelope className="text-red-300 mr-3" aria-label="Email" /><a href="mailto:se1832g6bdss@gmail.com" className="text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)] hover:text-yellow-200 transition-colors">se1832g6bdss@gmail.com</a></li>
            </ul>
          </div>
          {/* Google Maps */}
          <div className="w-full h-48 lg:h-full rounded overflow-hidden shadow-lg flex items-center justify-center">
            <iframe
              title="Google Maps - FPT University HCMC"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3918.994175172034!2d106.80730807503695!3d10.841127689310934!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31752731176b07b1%3A0xb752b24b379bae5e!2sFPT%20University%20HCMC!5e0!3m2!1sen!2s!4v1625656510192!5m2!1sen!2s"
              width="100%"
              height="100%"
              style={{ border: 0, minHeight: '180px' }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
        <div className="text-center pt-8">
          <p className="flex items-center justify-center text-sm text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)]">
            Được phát triển với <FaHeart className="mx-2 text-red-300 animate-pulse drop-shadow-[0_2px_2px_rgba(0,0,0,1)]" aria-label="Yêu thương" /> bởi Dòng Máu Lạc Việt &copy; {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer; 
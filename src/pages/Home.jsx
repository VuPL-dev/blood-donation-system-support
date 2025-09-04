import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { blogService } from '../services/blogService';
import { FaHeartbeat, FaHandHoldingHeart, FaHospital, FaClock, FaQuoteLeft, FaUserCheck, FaClipboardCheck, FaTint, FaBed } from 'react-icons/fa';
import { BsDroplet, BsCheckCircle, BsQuestionCircle } from 'react-icons/bs';
import heroImage from '../assets/BloodDonation.jpg';
import BlogSection from '../components/BlogSection';
import { useState as useReactState } from 'react';
import { useAuth } from '../context/AuthContext';

// SEO meta tags
// Add this at the top of your component file (or use react-helmet if available)
document.title = 'Trang Chủ | Dòng Máu Lạc Việt';
const metaDescription = document.querySelector('meta[name="description"]');
if (metaDescription) {
  metaDescription.setAttribute('content', 'Trang chủ hệ thống hiến máu: Đăng ký hiến máu, xem lợi ích, quy trình, câu hỏi thường gặp, câu chuyện thành công và tin tức mới nhất.');
} else {
  const meta = document.createElement('meta');
  meta.name = 'description';
  meta.content = 'Trang chủ hệ thống hiến máu: Đăng ký hiến máu, xem lợi ích, quy trình, câu hỏi thường gặp, câu chuyện thành công và tin tức mới nhất.';
  document.head.appendChild(meta);
}

const testimonials = [
  {
    name: 'Nguyễn Văn A',
    image: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=facearea&w=256&q=80',
    quote: 'Tôi đã hiến máu 10 lần và mỗi lần đều cảm thấy tự hào vì đã giúp đỡ được cộng đồng. Đội ngũ rất chuyên nghiệp và thân thiện!',
    role: 'Nhà hiến máu lâu năm',
  },
  {
    name: 'Trần Thị B',
    image: 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=facearea&w=256&q=80',
    quote: 'Lần đầu hiến máu, tôi rất lo lắng nhưng mọi thứ diễn ra nhanh chóng và an toàn. Tôi sẽ tiếp tục tham gia!',
    role: 'Người hiến máu lần đầu',
  },
  {
    name: 'Lê Minh C',
    image: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=facearea&w=256&q=80',
    quote: 'Nhờ những giọt máu quý giá, mẹ tôi đã được cứu sống. Xin cảm ơn các nhà hiến máu và đội ngũ tổ chức!',
    role: 'Người nhà bệnh nhân',
  },
];

const Home = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeAccordion, setActiveAccordion] = useState(null);
  const heroRef = useRef(null);
  const [testimonialIndex, setTestimonialIndex] = useReactState(0);
  const nextTestimonial = () => setTestimonialIndex((testimonialIndex + 1) % testimonials.length);
  const prevTestimonial = () => setTestimonialIndex((testimonialIndex - 1 + testimonials.length) % testimonials.length);

  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && user.role === 'staff') {
      navigate('/staff-dashboard', { replace: true });
    } else if (user && user.role === 'manager') {
      navigate('/manager-dashboard', { replace: true });
    } else if (user && user.role === 'admin') {
      navigate('/admin-dashboard', { replace: true });
    }
  }, [user, navigate]);
  
  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const data = await blogService.getAllArticles();
        setArticles(data);
      } catch (err) {
        setError('Không thể tải bài viết');
        console.error('Lỗi khi tải bài viết:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchArticles();
  }, []);

  if (user && (user.role === 'staff' || user.role === 'manager' || user.role === 'admin')) return null;

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return ''; // Invalid date
      return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (error) {
      console.error('Lỗi định dạng ngày:', error);
      return '';
    }
  };

  const stats = [
    { icon: <FaHeartbeat className="text-4xl" />, number: '150,000+', text: 'Sinh mạng được cứu' },
    { icon: <FaHandHoldingHeart className="text-4xl" />, number: '50,000+', text: 'Người hiến máu thường xuyên' },
    { icon: <FaHospital className="text-4xl" />, number: '100+', text: 'Ngân hàng máu' },
    { icon: <FaClock className="text-4xl" />, number: '24/7', text: 'Hỗ trợ' },
  ];

  const benefits = [
    {
      title: 'Kiểm tra sức khỏe',
      description: 'Kiểm tra sức khỏe miễn phí trước mỗi lần hiến máu',
      icon: <BsCheckCircle className="text-3xl" />,
    },
    {
      title: 'Cứu sống mạng người',
      description: 'Một lần hiến máu có thể cứu sống ba người',
      icon: <BsDroplet className="text-3xl" />,
    },
    {
      title: 'Cộng đồng',
      description: 'Tham gia cộng đồng những người hiến máu cứu người',
      icon: <FaHandHoldingHeart className="text-3xl" />,
    },
  ];

  const faqs = [
    {
      question: 'Ai có thể hiến máu?',
      answer: 'Hầu hết mọi người từ 18-65 tuổi, nặng trên 50kg và có sức khỏe tốt đều có thể hiến máu.',
    },
    {
      question: 'Tôi có thể hiến máu bao lâu một lần?',
      answer: 'Bạn có thể hiến máu toàn phần 3 tháng một lần.',
    },
    {
      question: 'Hiến máu có an toàn không?',
      answer: 'Có, hiến máu hoàn toàn an toàn. Mỗi người hiến máu sẽ được sử dụng thiết bị vô trùng mới.',
    },
    {
      question: 'Quá trình hiến máu mất bao lâu?',
      answer: 'Thời gian hiến máu thực tế khoảng 8-10 phút. Toàn bộ quá trình mất khoảng 1 giờ.',
    },
  ];

  // Icons for process steps
  const processIcons = [
    <FaUserCheck className="text-4xl md:text-5xl text-red-500" aria-label="Đăng ký" />,
    <FaClipboardCheck className="text-4xl md:text-5xl text-red-500" aria-label="Kiểm tra sức khỏe" />,
    <FaTint className="text-4xl md:text-5xl text-red-500" aria-label="Hiến máu" />,
    <FaBed className="text-4xl md:text-5xl text-red-500" aria-label="Nghỉ ngơi" />,
  ];

  const heroBgImage = 'https://cdn.thuvienphapluat.vn/uploads/tintuc/2023/07/27/hien-mau-nhan-dao.jpeg'; // hoặc link ảnh bạn vừa gửi

  

  return (
    <div className="min-h-screen bg-brand-white">
      {/* Hero Section */}
      <div
        id="hero"
        className="relative py-32 overflow-hidden flex items-center min-h-[500px]"
        style={{
          backgroundImage: `linear-gradient(rgba(139,0,0,0.85),rgba(192,0,0,0.7)), url('${heroBgImage}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
        aria-label="Hiến máu cứu người - banner"
      >
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between">
          <div className="md:w-2/3 lg:w-1/2 mb-10 md:mb-0 flex flex-col justify-center items-start">
            <motion.h1
              className="text-5xl md:text-6xl font-extrabold text-brand-white mb-6 leading-tight drop-shadow-lg"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <span className="block">Ai cũng có thể là anh hùng.</span>
              <motion.span
                className="block text-brand-gold"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.8 }}
              >
                Một giọt máu – Một cuộc đời.
              </motion.span>
            </motion.h1>
            <motion.p
              className="text-2xl text-brand-white mb-8"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
            >
              Hãy cùng chúng tôi cứu sống hàng triệu người bằng hành động nhỏ bé nhưng ý nghĩa này.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.8 }}
            >
              <Link
                to="/events"
                className="flex items-center gap-2 bg-brand-white text-brand-red px-10 py-5 rounded-full text-xl font-bold shadow-lg hover:bg-gradient-to-r hover:from-brand-red hover:to-brand-gold hover:text-brand-white transition duration-300 focus:outline-none focus:ring-2 focus:ring-brand-red"
                aria-label="Đặt lịch hiến máu"
              >
                <BsDroplet className="text-2xl animate-bounce" />
                Đặt lịch hiến máu
              </Link>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Anchor Links for Navigation (hidden on mobile, visible on desktop) */}
      <div className="hidden md:flex justify-center gap-8 py-4 bg-brand-white shadow-sm sticky top-0 z-30">
        <a href="#benefits" className="text-brand-red font-semibold hover:underline">Lợi ích</a>
        <a href="#process" className="text-brand-red font-semibold hover:underline">Quy trình</a>
        <a href="#faq" className="text-brand-red font-semibold hover:underline">FAQ</a>
        <a href="#testimonials" className="text-brand-red font-semibold hover:underline">Câu chuyện thành công</a>
        <a href="#blog" className="text-brand-red font-semibold hover:underline">Tin tức</a>
        <a href="#cta" className="text-brand-red font-semibold hover:underline">Đăng ký</a>
      </div>

      {/* Benefits Section */}
      <div id="benefits" className="py-20 bg-gradient-to-b from-white to-red-50">
        <div className="container mx-auto px-4">
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4 drop-shadow">
              Lợi Ích Của Việc Hiến Máu
            </h2>
            <p className="text-xl md:text-2xl text-gray-600">
              Khám phá cách đóng góp của bạn tạo nên sự khác biệt
            </p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {benefits.map((benefit, index) => (
              <motion.div
                key={index}
                className="bg-white p-10 rounded-3xl border border-red-100 shadow-xl hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 flex flex-col items-center text-center"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <div className="text-red-500 mb-6 text-5xl flex items-center justify-center" aria-label={benefit.title}>
                  {benefit.icon}
                </div>
                <h3 className="text-2xl font-bold mb-3 text-gray-900">{benefit.title}</h3>
                <p className="text-lg text-gray-600">{benefit.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="py-20 bg-red-50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                className="text-center p-6 bg-white rounded-xl shadow-md"
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <div className="text-red-600 mb-3">{stat.icon}</div>
                <div className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600">{stat.text}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Process Section */}
      <div id="process" className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4 drop-shadow">
              Quy Trình Hiến Máu
            </h2>
            <p className="text-xl md:text-2xl text-gray-600">
              Tìm hiểu các bước đơn giản để trở thành người hiến máu
            </p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            {[
              { title: 'Đăng Ký', desc: 'Điền thông tin cá nhân và lịch sử y tế' },
              { title: 'Kiểm Tra', desc: 'Kiểm tra sức khỏe và chỉ số máu cơ bản' },
              { title: 'Hiến Máu', desc: 'Quá trình hiến máu an toàn và nhanh chóng' },
              { title: 'Nghỉ Ngơi', desc: 'Nghỉ ngơi và phục hồi sau khi hiến máu' },
            ].map((step, idx) => (
              <motion.div
                key={idx}
                className="bg-white p-10 rounded-3xl border border-red-100 shadow-xl hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 flex flex-col items-center text-center"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: idx * 0.2 }}
              >
                <div className="mb-6 flex items-center justify-center">{processIcons[idx]}</div>
                <h3 className="text-2xl font-bold mb-3 text-gray-900">{step.title}</h3>
                <p className="text-lg text-gray-600">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Blog Section */}
      <div id="blog">
        {!loading && !error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <BlogSection 
              articles={articles} 
              limit={3} 
              showSeeMore={true}
              title="Bài Viết Mới Nhất"
            />
          </motion.div>
        )}
      </div>

      {/* Testimonial/Success Story Section */}
      <div id="testimonials" className="py-20 bg-gradient-to-r from-red-100 to-red-50">
        <div className="container mx-auto px-4">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4 drop-shadow">Câu Chuyện Thành Công</h2>
            <p className="text-xl md:text-2xl text-gray-600">Lắng nghe chia sẻ từ những người hiến máu và người nhận máu</p>
          </motion.div>
          <div className="flex flex-col items-center">
            <motion.div
              key={testimonialIndex}
              className="bg-white p-10 rounded-3xl border border-red-100 shadow-xl flex flex-col items-center text-center max-w-xl w-full relative"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <img
                src={testimonials[testimonialIndex].image}
                alt={`Ảnh của ${testimonials[testimonialIndex].name}`}
                className="w-28 h-28 rounded-full object-cover mb-4 border-4 border-red-200 shadow-lg"
                loading="lazy"
              />
              <FaQuoteLeft className="text-red-400 text-3xl mb-4" aria-label="Trích dẫn" />
              <p className="text-xl md:text-2xl text-gray-700 italic mb-6 font-medium">"{testimonials[testimonialIndex].quote}"</p>
              <div className="font-bold text-red-600 text-lg">{testimonials[testimonialIndex].name}</div>
              <div className="text-gray-500 text-base">{testimonials[testimonialIndex].role}</div>
              {/* Carousel controls */}
              <div className="flex justify-center gap-4 mt-8">
                <button onClick={prevTestimonial} aria-label="Câu chuyện trước" className="w-10 h-10 rounded-full bg-red-100 hover:bg-red-200 text-red-600 font-bold text-2xl flex items-center justify-center shadow transition-all">&#8592;</button>
                <button onClick={nextTestimonial} aria-label="Câu chuyện tiếp theo" className="w-10 h-10 rounded-full bg-red-100 hover:bg-red-200 text-red-600 font-bold text-2xl flex items-center justify-center shadow transition-all">&#8594;</button>
              </div>
            </motion.div>
            {/* Dots indicator */}
            <div className="flex gap-2 mt-6">
              {testimonials.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setTestimonialIndex(idx)}
                  className={`w-3 h-3 rounded-full ${testimonialIndex === idx ? 'bg-red-500' : 'bg-red-200'} transition-all`}
                  aria-label={`Chọn câu chuyện ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div id="faq" className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Câu Hỏi Thường Gặp
            </h2>
            <p className="text-xl text-gray-600">
              Tìm hiểu thêm về quá trình hiến máu
            </p>
          </motion.div>
          <div className="max-w-3xl mx-auto">
            {faqs.map((faq, index) => (
              <motion.div
                key={index}
                className="mb-4"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <button
                  className={`w-full text-left p-4 rounded-lg bg-white shadow-md hover:shadow-lg transition-shadow duration-300 ${
                    activeAccordion === index ? 'bg-red-50' : ''
                  }`}
                  onClick={() => setActiveAccordion(activeAccordion === index ? null : index)}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-lg text-gray-800">{faq.question}</span>
                    <BsQuestionCircle className={`transform transition-transform duration-300 ${
                      activeAccordion === index ? 'rotate-180 text-red-600' : 'text-gray-400'
                    }`} />
                  </div>
                  {activeAccordion === index && (
                    <p className="mt-4 text-gray-600">{faq.answer}</p>
                  )}
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div id="cta" className="py-20 bg-red-600">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl font-bold text-white mb-8">
              Hãy Trở Thành Người Hiến Máu Ngay Hôm Nay
            </h2>
            <Link
              to="/events"
              className="bg-white text-red-600 px-8 py-4 rounded-full hover:bg-red-50 transition duration-300 inline-flex items-center text-lg font-semibold"
            >
              Đăng Ký Hiến Máu
              <BsDroplet className="ml-2" />
            </Link>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Home; 
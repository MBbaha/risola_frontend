import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import './chekRoyxati.css';
import KvitansiyaVaraq, { chekVaqti, digits, groupInt } from './KvitansiyaVaraq';  // chop etiladigan chek bilan bir xil varaq

const BASE_URL = 'https://backendrisola-production.up.railway.app';

// Bazadagi yozuv → chek varag'i uchun maydonlar (Kvitansiya sahifasidagi ko'rinishda)
const recordToForm = (item) => {
  const qoshimcha = digits(item.qoshimchatolov);
  const xona = String(item.amountroom ?? '');
  return {
    fullname: item.fullname || '',
    phonenumber: item.phonenumber || '',
    location: item.location || '',
    sana: item.sana || '',
    summa: groupInt(digits(item.summa)),
    tartibraqam: item.tartibraqam || '',
    kvitansiyakod: item.kvitansiyakod || '',
    kassir: item.kassir || '',
    qoshimchatolov: Number(qoshimcha) ? groupInt(qoshimcha) : '',   // 0 bo'lsa chekda bo'sh turadi
    amountpeople: String(item.amountpeople ?? ''),
    amountroom: xona && xona !== '0' ? xona : '',
    dollar: item.dollar || '',
  };
};

// html2canvas'ning ikki kamchiligini faqat PDF uchun olingan nusxada tuzatamiz
// (sahifadagi asl varaqqa tegilmaydi):
const prepareClone = (clonedDoc) => {
  const win = clonedDoc.defaultView;

  // 1) SVG alohida rasm qilib chiziladi va CSS fayldagi stillarni ko'rmaydi —
  //    himoya foni chiziqlarining stilini SVG ichiga yozib qo'yamiz.
  clonedDoc.querySelectorAll('.kv-sheet svg path').forEach(p => {
    const cs = win.getComputedStyle(p);
    p.setAttribute('style', [
      `fill:${cs.fill}`, `stroke:${cs.stroke}`, `stroke-opacity:${cs.strokeOpacity}`,
      `stroke-width:${cs.strokeWidth}`, `vector-effect:${cs.vectorEffect}`,
    ].join(';'));
  });

  // 2) html2canvas input ichidagi matnni pastga surib, kesib chizadi —
  //    har bir ko'rinadigan inputni aynan o'sha stildagi oddiy blok bilan almashtiramiz.
  clonedDoc.querySelectorAll('.kv-sheet input').forEach(inp => {
    const cs = win.getComputedStyle(inp);
    if (cs.display === 'none') return;
    const box = clonedDoc.createElement('div');
    for (let i = 0; i < cs.length; i++) {
      box.style.setProperty(cs[i], cs.getPropertyValue(cs[i]));
    }
    box.style.whiteSpace = 'pre';
    box.style.overflow = 'hidden';
    box.textContent = inp.value;
    inp.replaceWith(box);
  });

  // 3) Talon | kvitansiya orasidagi uzuq qirqish chizig'i (0.25 mm × 1.6 mm gradient)
  //    juda ingichka bo'lgani uchun html2canvas uni chiza olmaydi —
  //    xuddi shu o'lchamdagi kichik bo'laklar bilan almashtiramiz.
  clonedDoc.querySelectorAll('.kv-sheet .kv-cut').forEach(cut => {
    const MM = 96 / 25.4;                       // 1 mm = 3.78 px
    const h = cut.getBoundingClientRect().height;
    cut.style.background = 'none';
    const first = cut.firstChild;
    for (let y = 0; y < h; y += 1.6 * MM) {
      const dash = clonedDoc.createElement('i');
      dash.style.cssText =
        `position:absolute;left:50%;top:${y}px;width:${0.25 * MM}px;height:${Math.min(0.8 * MM, h - y)}px;` +
        'margin-left:' + (-0.125 * MM) + 'px;background:#000;';
      cut.insertBefore(dash, first);
    }
  });
};

export default function ChekRoyxati() {
  const [cheklar, setCheklar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const componentRef = useRef();
  const navigate = useNavigate();

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/api/userKvitansiya/getUsers`);
        if (res.data.success) {
          setCheklar(res.data.data);
          setError('');
        } else {
          setError(res.data.message);
        }
      } catch (err) {
        setError("Server bilan bog'lanishda xatolik yuz berdi.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleDelete = (id) => {
    setDeleteId(id);
    setShowPasswordModal(true);
  };

  const confirmDelete = async () => {
    const secretCode = '6062';
    if (passwordInput !== secretCode) {
      alert("❌ Noto'g'ri kod!");
      return;
    }
    try {
      await axios.delete(`${BASE_URL}/api/userKvitansiya/delete/${deleteId}`);
      setCheklar(prev => prev.filter(item => item._id !== deleteId));
      alert("✅ Kvitansiya muvaffaqiyatli o'chirildi.");
    } catch (err) {
      alert("❌ O'chirishda xatolik yuz berdi.");
    } finally {
      setShowPasswordModal(false);
      setPasswordInput('');
      setDeleteId(null);
    }
  };

  useEffect(() => {
    const generatePDF = async () => {
      if (!selectedItem) return;
      try {
        // shrift va logotip to'liq yuklanib, varaq chizilib bo'lishini kutamiz
        if (document.fonts?.ready) await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const input = componentRef.current;
        if (!input) return;
        await Promise.all([...input.querySelectorAll('img')].map(img =>
          img.complete ? null : new Promise(resolve => { img.onload = img.onerror = resolve; })
        ));

        const canvas = await html2canvas(input, {
          scale: 4,                 // tiniq bo'lishi uchun (~380 dpi)
          backgroundColor: '#ffffff',
          useCORS: true,
          logging: false,
          onclone: prepareClone,
        });
        // chop etishdagidek: A4 varaq, chek tepada aniq 210 × 60 mm
        const pdf = new jsPDF('p', 'mm', 'a4');
        pdf.addImage(canvas, 'PNG', 0, 0, 210, 60, undefined, 'FAST');   // 'FAST' — fayl hajmi kichik bo'lsin
        pdf.save(`kvitansiya_${selectedItem.tartibraqam || selectedItem._id}.pdf`);
      } catch (error) {
        console.error('PDF yaratishda xatolik:', error);
        alert("❌ PDF yaratishda xatolik yuz berdi.");
      } finally {
        setSelectedItem(null);
      }
    };
    generatePDF();
  }, [selectedItem]);

  const handleDownload = (item) => {
    if (selectedItem) return;   // oldingi PDF hali tayyorlanmoqda
    setSelectedItem(item);
  };

  const filteredData = cheklar.filter(item => {
    const term = searchTerm.toLowerCase();
    return (
      item.fullname?.toLowerCase().includes(term) ||
      item.phonenumber?.toLowerCase().includes(term) ||
      item.tartibraqam?.toLowerCase().includes(term) ||
      item.location?.toLowerCase().includes(term)
    );
  });

  const totalPeople = filteredData.reduce((sum, item) => sum + Number(item.amountpeople || 0), 0);

  return (
    <div className="cheklar-wrapper">
      <h1>Cheklar ro'yxati</h1>

      <div className="action-buttons">
        <div className="button-group">
          <button onClick={() => navigate('/')}>Asosiy sahifaga</button>
          <button onClick={() => navigate('/kvitansiya')}>Yangi kvitansiya</button>
        </div>
        <input
          type="search"
          className="search-input"
          placeholder="🔍 Qidirish..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="summary-box">
        <p><strong>Jami kvitansiyalar:</strong> {filteredData.length} ta</p>
        <p><strong>Jami insonlar soni:</strong> {totalPeople} nafar</p>
      </div>

      {loading ? (
        <p>Yuklanmoqda...</p>
      ) : error ? (
        <p style={{ color: 'red' }}>{error}</p>
      ) : (
        <div className="table-container">
          <table className="cheklar-table">
            <thead>
              <tr>
                <th>№</th>
                <th>Uchish sanasi</th>
                <th>Ism Familya</th>
                <th>Telefon</th>
                <th>Yashash manzili</th>
                <th>To'lov summasi</th>
                <th>Necha kishiga</th>
                <th>Qo'shimcha to'lov</th>
                <th>Qo'shimcha xona</th>
                <th>Tartib raqami</th>
                <th>Chek sanasi</th>
                <th>Dollar kursi</th>
                <th>Amallar</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((item, index) => (
                <tr key={item._id}>
                  <td>{index + 1}</td>
                  <td>{item.sana?.slice(0, 10)}</td>
                  <td>{item.fullname}</td>
                  <td>{item.phonenumber}</td>
                  <td>{item.location}</td>
                  <td>{Number(item.summa || 0).toLocaleString()} so'm</td>
                  <td>{item.amountpeople}</td>
                  <td>{Number(item.qoshimchatolov || 0).toLocaleString()} so'm</td>
                  <td>{item.amountroom || '-'}</td>
                  <td>{item.tartibraqam}</td>
                  <td>{formatDate(item.createdAt)}</td>
                  <td>{Number(item.dollar || 0).toLocaleString()} so'm</td>
                  <td>
                    <button className="delete" onClick={() => handleDelete(item._id)}>O'chirish</button>
                    <button onClick={() => handleDownload(item)} disabled={!!selectedItem}>
                      {selectedItem?._id === item._id ? 'Tayyorlanmoqda…' : 'Yuklash'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showPasswordModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Maxfiy kodni kiriting:</h3>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Parol..."
              className="password-input"
            />
            <div className="modal-buttons">
              <button onClick={confirmDelete}>Tasdiqlash</button>
              <button onClick={() => {
                setShowPasswordModal(false);
                setPasswordInput('');
                setDeleteId(null);
              }}>Bekor qilish</button>
            </div>
          </div>
        </div>
      )}

      {/* PDF uchun yashirin varaq — chop etiladigan chek bilan aynan bir xil (kv-print ko'rinishi) */}
      <div className="kv-print" aria-hidden="true" style={{ position: 'fixed', left: '-10000px', top: 0, pointerEvents: 'none' }}>
        {selectedItem && (
          <fieldset className="kv-fieldset" disabled>
            <KvitansiyaVaraq
              ref={componentRef}
              form={recordToForm(selectedItem)}
              vaqt={chekVaqti(selectedItem.createdAt || Date.now())}
              ofis={Boolean(selectedItem.kvitansiyakod)}
              saved
              readOnly
            />
          </fieldset>
        )}
      </div>
    </div>
  );
}

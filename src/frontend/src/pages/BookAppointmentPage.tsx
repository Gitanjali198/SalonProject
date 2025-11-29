import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const BookAppointmentPage: React.FC = () => {
  const { user } = useAuth();
  const [form, setForm] = useState({
    date: '',
    time: '',
    salon: '',
    service: 'Haircut',
    notes: ''
  });
  const [submitted, setSubmitted] = useState(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Placeholder: in a future iteration we'll POST to backend
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Book Appointment</h1>
          <p className="text-gray-600 mb-6">Schedule a visit to your preferred salon. We'll add real bookings soon.</p>

          {submitted ? (
            <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-4">
              <p className="font-medium mb-1">Request submitted!</p>
              <p className="text-sm">Thanks {user?.name || 'there'} — we recorded your appointment request for {form.date} at {form.time}. This is a preview flow; no real booking has been created yet.</p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input type="date" name="date" value={form.date} onChange={onChange} required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
                  <input type="time" name="time" value={form.time} onChange={onChange} required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Salon</label>
                <input type="text" name="salon" placeholder="e.g., Glow Studio, MG Road" value={form.salon} onChange={onChange} required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Service</label>
                <select name="service" value={form.service} onChange={onChange} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500">
                  <option>Haircut</option>
                  <option>Hair color</option>
                  <option>Styling</option>
                  <option>Consultation</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
                <textarea name="notes" value={form.notes} onChange={onChange} rows={3} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" placeholder="Any preferences or details" />
              </div>

              <div className="pt-2">
                <button type="submit" className="w-full bg-purple-600 text-white py-3 px-6 rounded-lg hover:bg-purple-700 transition-colors font-medium">
                  Submit Request
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookAppointmentPage;

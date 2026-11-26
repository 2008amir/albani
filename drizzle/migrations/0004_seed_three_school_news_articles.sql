INSERT INTO public.news (title, description, content_html, status, published_at)
VALUES
  (
    'Student Portal Now Available',
    'Students can now sign in securely to view published results, fee records and school announcements in one place.',
    '<p>We are pleased to introduce the Albani Katsina student portal. Students can use their school-issued registration number and password to view published results, check fee records and read school announcements.</p><p>Accounts are issued by the school office. For the security of your records, do not share your password with anyone. Students signing in for the first time should follow the prompt to choose a new password.</p>',
    'published',
    now()
  ),
  (
    'Admission Enquiries Open for Our Programmes',
    'Families can make enquiries about admission into our Islamiyya, Tahfiz and Extra programmes through the school office.',
    '<p>Families interested in Albani Katsina are welcome to make admission enquiries for our Islamiyya, Tahfiz and Extra programmes.</p><p>Please contact the school office for guidance on available classes, registration requirements and the documents needed for enrolment. Our staff will provide the current admission information and assist with the process.</p>',
    'published',
    now() - interval '1 day'
  ),
  (
    'Attendance, Punctuality and Daily Qur’an Revision',
    'Students are reminded to attend classes promptly, maintain good character and keep up with their daily Qur’an revision.',
    '<p>Regular attendance and punctuality are essential for steady academic progress. Students are encouraged to arrive on time, prepare their learning materials and participate fully in every lesson.</p><p>We also remind students to maintain good character and set aside time each day for Qur’an memorisation and revision. Consistent effort at school and at home helps every learner make meaningful progress.</p>',
    'published',
    now() - interval '2 days'
  );
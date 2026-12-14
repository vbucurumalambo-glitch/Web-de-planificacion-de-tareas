-- OPCIONAL: tareas de ejemplo para no ver la lista vacía.
-- Se ejecuta DENTRO de tasks_db y después de arrancar Spring Boot una vez,
-- porque Hibernate es quien crea la tabla "tasks".
INSERT INTO tasks (name, description, due_date, status) VALUES
  ('Terminar el taller de bases de datos', 'Completar las fases 3 y 4 y subir el backup al repositorio.', CURRENT_DATE + 2, 'ENPROGRESO'),
  ('Estudiar para el examen de Java', 'Repasar clases, objetos, arreglos y colecciones.', CURRENT_DATE + 4, 'PORHACER'),
  ('Pagar el servicio de internet', 'Hacerlo antes de la fecha de corte para evitar el recargo.', CURRENT_DATE, 'DONE'),
  ('Preparar la exposición del viernes', 'Armar cinco diapositivas y ensayar el discurso en voz alta.', CURRENT_DATE + 5, 'PORHACER'),
  ('Rutina de piernas en el gimnasio', 'Sentadillas, prensa y 20 minutos de cardio.', CURRENT_DATE + 1, 'ENPROGRESO');

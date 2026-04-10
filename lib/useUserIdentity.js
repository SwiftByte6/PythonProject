'use client';
import { useState, useEffect } from 'react';

export function useUserIdentity() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        const storedUser = localStorage.getItem('collab_user');
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        } else {
            const colors = ['#EF4444', '#F97316', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899'];
            const animals = ['Aardvark', 'Baboon', 'Cheetah', 'Dolphin', 'Elephant', 'Falcon', 'Giraffe', 'Hippo', 'Iguana', 'Jaguar'];
            
            const randomColor = colors[Math.floor(Math.random() * colors.length)];
            const randomName = 'Anonymous ' + animals[Math.floor(Math.random() * animals.length)];
            
            const newUser = {
                id: crypto.randomUUID(),
                name: randomName,
                color: randomColor
            };
            
            localStorage.setItem('collab_user', JSON.stringify(newUser));
            setUser(newUser);
        }
    }, []);

    return user;
}
